/* Standalone review session page (session.html): only the card,
 * Anki style. Reads the topic selection saved by review.html, builds
 * the queue with srs-core, grades with the day buttons, persists
 * progress and auto-syncs through the same Cloudflare Worker config
 * as the setup page. No header/nav/setup markup exists on this page. */
(() => {
  'use strict';

  /* Exactly the buttons Faraz asked for: Super hard, Repeat, then
   * 1, 2, 4, 6, 8 days (3, 5, 7 removed). Day buttons show only
   * "N day(s)" — no key labels. */
  const GRADE_DAYS = [1, 2, 4, 6, 8];

  const esc = value => String(value ?? '').replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function gradeButtonsHtml(repeatAfter) {
    return `<div class="review-grades" role="group" aria-label="Choose when this word returns">
              <button class="btn grade-super" type="button" data-choice="super">Super hard<small>after 2 cards</small></button>
              <button class="btn grade-repeat" type="button" data-choice="repeat">Repeat<small>after ${repeatAfter} cards</small></button>
              ${GRADE_DAYS.map(n => `<button class="btn grade-day grade-day-${n}" type="button" data-choice="days" data-days="${n}">${n} ${n === 1 ? 'day' : 'days'}</button>`).join('')}
            </div>`;
  }

  function selectedEntries(entries, topics) {
    const chosen = new Set(topics || []);
    return entries.filter(entry => entry.topics.some(topic => chosen.has(topic)));
  }

  /* Exported for Node tests (tools/test-session.mjs). */
  if (typeof window !== 'undefined') {
    window.DD_SESSION = { GRADE_DAYS, gradeButtonsHtml, selectedEntries };
  }

  const root = typeof document !== 'undefined'
    ? document.querySelector('#session-root') : null;
  if (!root) return; /* Node test / not the session page */

  const entries = window.DD_VOCAB_ENTRIES;
  const srs = window.DD_SRS;
  const syncCore = window.DD_SYNC;
  const STATE_KEY = 'deutsch-daily-srs-v1';
  const SELECTION_KEY = 'deutsch-daily-srs-selection-v1';
  const CLOUD_KEY = 'deutsch-daily-cloud-sync-v1';

  let state = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
    if (parsed && typeof parsed === 'object') state = parsed;
  } catch { /* start fresh */ }
  let selection = null;
  try {
    const parsed = JSON.parse(localStorage.getItem(SELECTION_KEY) || 'null');
    if (parsed && Array.isArray(parsed.topics)) selection = parsed;
  } catch { /* no saved selection */ }

  /* No topics chosen yet: the setup page is where that happens. */
  if (!selection || !selection.topics.length) {
    location.replace('./review.html');
    return;
  }
  if (!selection.direction) selection.direction = 'en-de';
  if (!selection.size) selection.size = 20;

  let cloudConfig = null;
  try {
    const parsed = JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null');
    if (parsed && parsed.url && parsed.code) cloudConfig = parsed;
  } catch { /* not connected */ }

  let session = null;
  let cloudSyncTimer = null;
  let cloudSyncRunning = false;
  let cloudSyncPending = false;
  let cloudDirty = false;

  function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* storage full/blocked */ }
  }
  function saveSelection() {
    try { localStorage.setItem(SELECTION_KEY, JSON.stringify(selection)); } catch { /* ignore */ }
  }
  function pool() { return selectedEntries(entries, selection.topics); }

  function directionFor(entry) {
    if (selection.direction === 'mixed') {
      /* Stable per word per day, so a requeued card keeps its direction. */
      const seed = srs.keyFor(entry) + srs.dayStart();
      let hash = 0;
      for (const ch of seed) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
      return hash % 2 ? 'de-en' : 'en-de';
    }
    return selection.direction;
  }

  function newSession(queue) {
    return {
      queue, index: 0, revealed: false, reviewed: 0,
      counts: { superHard: 0, repeat: 0, days: {} },
      repeatCounts: new Map()
    };
  }

  function startSession() {
    const queue = srs.buildQueue(pool(), state, { size: selection.size });
    if (!queue.length) return emptySummary();
    session = newSession(queue);
    card();
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {
        const el = root.querySelector('#session-status');
        if (el) el.textContent = 'Fullscreen is not available in this browser.';
      });
    }
  }

  function card() {
    const entry = session.queue[session.index];
    if (!entry) return summary();
    const direction = directionFor(entry);
    const prompt = direction === 'en-de' ? entry.english : entry.german;
    const answer = direction === 'en-de' ? entry.german : entry.english;
    const repeatAfter = srs.repeatSpacing(session.repeatCounts.get(srs.keyFor(entry)) || 0);
    const total = session.queue.length;
    root.innerHTML = `
      <div class="review-session">
        <div class="session-topbar">
          <strong class="session-count">${session.index + 1} of ${total}</strong>
          <span class="pill session-chip">${esc(srs.primaryTopic(entry))} · ${esc(entry.category)}</span>
          <span class="session-top-actions">
            <button class="btn session-icon-btn" type="button" data-review="fullscreen" aria-label="Toggle fullscreen" title="Fullscreen">⛶</button>
            <button class="btn link" type="button" data-review="quit">End session</button>
          </span>
        </div>
        <progress max="${total}" value="${session.index}" aria-label="Review progress"></progress>
        <div class="session-card">
          <p class="muted small session-direction">${direction === 'en-de' ? 'Say it in German' : 'What does it mean in English?'}</p>
          <p class="prompt session-prompt" ${direction === 'de-en' ? 'lang="de"' : ''}>${esc(prompt)}</p>
          ${session.revealed ? `
          <div class="feedback">
            <p class="prompt session-answer" ${direction === 'en-de' ? 'lang="de"' : ''}>${esc(answer)}</p>
            <div class="actions">
              <button class="btn" type="button" data-review="audio">🔊 Listen to German</button>
            </div>
            <p class="muted small">When should this word come back?</p>
            ${gradeButtonsHtml(repeatAfter)}
          </div>` : `
          <div class="actions">
            <button class="btn primary" type="button" data-review="reveal">Show answer</button>
          </div>
          <p class="muted small">Say the answer out loud first, then reveal.</p>`}
        </div>
        <p class="status session-status" role="status" aria-live="polite" id="session-status"></p>
      </div>`;
    root.querySelector('[data-review=quit]').addEventListener('click', summary);
    root.querySelector('[data-review=fullscreen]').addEventListener('click', toggleFullscreen);
    root.querySelector('[data-review=reveal]')?.addEventListener('click', reveal);
    root.querySelector('[data-review=audio]')?.addEventListener('click', () => {
      window.DD_SPEECH.play(entry.german, { rate: 0.9, voice: '' },
        text => { root.querySelector('#session-status').textContent = text; });
    });
    root.querySelectorAll('[data-choice]').forEach(button =>
      button.addEventListener('click', () => choose(button.dataset.choice, Number(button.dataset.days || 0))));
    if (session.revealed) root.querySelector('[data-choice="repeat"]')?.focus();
    else root.querySelector('[data-review=reveal]')?.focus();
  }

  function reveal() {
    if (!session || session.revealed) return;
    session.revealed = true;
    card();
  }

  function choose(choice, days) {
    if (!session || !session.revealed) return;
    const entry = session.queue[session.index];
    const key = srs.keyFor(entry);
    const existing = state[key] || srs.newCard();
    if (choice === 'days') {
      if (!GRADE_DAYS.includes(days)) return;
      state[key] = srs.scheduleDays(existing, days);
      session.counts.days[days] = (session.counts.days[days] || 0) + 1;
    } else if (choice === 'repeat') {
      state[key] = srs.scheduleRepeat(existing);
      session.counts.repeat += 1;
      const times = session.repeatCounts.get(key) || 0;
      session.repeatCounts.set(key, times + 1);
      session.queue = srs.requeueAfter(session.queue, session.index, entry, srs.repeatSpacing(times));
    } else if (choice === 'super') {
      state[key] = srs.scheduleRepeat(existing);
      session.counts.superHard += 1;
      session.queue = srs.requeueAfter(session.queue, session.index, entry, srs.SUPER_HARD_SPACING);
    } else return;
    session.reviewed += 1;
    saveState();
    scheduleCloudSync();
    session.index += 1;
    session.revealed = false;
    card();
  }

  function summaryHtml(heading, body) {
    return `
      <div class="review-session">
        <div class="topic-result stack review-summary">
          <h2>${heading}</h2>
          ${body}
          <div class="actions">
            <button class="btn primary" type="button" data-review="again">Review more</button>
            <a class="btn" href="./review.html">Back to setup</a>
          </div>
          <p class="status session-status" role="status" aria-live="polite" id="session-status"></p>
        </div>
      </div>`;
  }

  function wireSummary() {
    root.querySelector('[data-review=again]').addEventListener('click', startSession);
  }

  function summary() {
    if (cloudConfig) cloudSync('after session');
    const totals = srs.stats(pool(), state);
    const counts = session ? session.counts : { superHard: 0, repeat: 0, days: {} };
    const daySummary = Object.keys(counts.days).sort((a, b) => a - b)
      .map(n => `${counts.days[n]} → ${n} ${n === '1' ? 'day' : 'days'}`).join(' · ');
    root.innerHTML = summaryHtml('Session complete', `
          <p><strong>${session ? session.reviewed : 0} cards reviewed</strong> · ${counts.superHard} Super hard · ${counts.repeat} Repeat${daySummary ? ' · ' + daySummary : ''}.</p>
          <p class="muted">${totals.due} words still due today in your selected topics · ${totals.learned} learned so far · ${totals.fresh} new words remaining. Come back tomorrow — the gaps are what make it stick.</p>`);
    session = null;
    wireSummary();
  }

  function emptySummary() {
    session = null;
    root.innerHTML = summaryHtml('Nothing due right now', `
          <p class="muted">Every word in your selected topics is scheduled for a later day.
          Pick more topics on the setup page, or come back tomorrow.</p>`);
    wireSummary();
  }

  document.addEventListener('keydown', event => {
    if (!session || event.target.matches('input, select, textarea')) return;
    if (!session.revealed && (event.code === 'Space' || event.code === 'Enter')) {
      if (event.target.closest('button')) return;
      event.preventDefault();
      reveal();
    } else if (session.revealed && GRADE_DAYS.includes(Number(event.key))) {
      choose('days', Number(event.key));
    } else if (session.revealed && (event.key === 'r' || event.key === 'R')) {
      choose('repeat');
    } else if (session.revealed && (event.key === 's' || event.key === 'S')) {
      choose('super');
    }
  });

  /* ---- Automatic cloud sync (same config as review.html) ----
   * Pull -> merge word by word (later review wins, so cards just
   * graded here are never overwritten) -> save -> push merged.
   * Failures never block studying; local progress is always kept. */
  function progressPayload() {
    return {
      app: 'deutsch-daily-srs', version: 1,
      exportedAt: new Date().toISOString(), state, selection
    };
  }

  async function cloudFetch(method, body, keepalive) {
    const response = await fetch(cloudConfig.url + '/progress', {
      method,
      keepalive: !!keepalive,
      headers: {
        'X-Sync-Code': syncCore.normalizeSyncCode(cloudConfig.code),
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    let data = null;
    try { data = await response.json(); } catch { /* non-JSON reply */ }
    return { status: response.status, data };
  }

  async function cloudSync(reason) {
    if (!cloudConfig) return;
    if (cloudSyncRunning) { cloudSyncPending = true; return; }
    cloudSyncRunning = true;
    try {
      const pulled = await cloudFetch('GET');
      if (pulled.status === 200 && pulled.data && pulled.data.payload) {
        if (!syncCore.progressPayloadProblem(pulled.data.payload)) {
          state = srs.mergeStates(state, pulled.data.payload.state).state;
          saveState();
          const remoteTopics = pulled.data.payload.selection &&
            Array.isArray(pulled.data.payload.selection.topics)
            ? pulled.data.payload.selection.topics : [];
          if (remoteTopics.length) {
            selection.topics = [...new Set([...selection.topics, ...remoteTopics])];
            saveSelection();
          }
        }
      } else if (pulled.status !== 404) {
        throw new Error('Worker replied ' + pulled.status);
      }
      const pushed = await cloudFetch('PUT', { payload: progressPayload() });
      if (pushed.status !== 200) throw new Error('upload failed, Worker replied ' + pushed.status);
      cloudDirty = false;
      cloudConfig.lastSyncedAt = new Date().toISOString();
      try { localStorage.setItem(CLOUD_KEY, JSON.stringify(cloudConfig)); } catch { /* ignore */ }
    } catch {
      const el = root.querySelector('#session-status');
      if (el) el.textContent = 'Sync did not go through — progress is safe on this device and will sync later.';
    } finally {
      cloudSyncRunning = false;
      if (cloudSyncPending) { cloudSyncPending = false; cloudSync(reason); }
    }
  }

  function scheduleCloudSync() {
    if (!cloudConfig) return;
    cloudDirty = true;
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => cloudSync('auto'), 5000);
  }

  function pushOnLeave() {
    if (!cloudConfig || !cloudDirty) return;
    cloudDirty = false;
    cloudFetch('PUT', { payload: progressPayload() }, true).catch(() => { /* next visit resyncs */ });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') pushOnLeave();
  });
  window.addEventListener('pagehide', pushOnLeave);

  startSession();
  if (cloudConfig) cloudSync('page open');
})();
