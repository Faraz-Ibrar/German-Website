/* Standalone review session page (session.html): only the card,
 * Anki style. Reads the topic selection saved by review.html, builds
 * the queue with srs-core, grades with the day buttons, persists
 * progress and auto-syncs through the same Cloudflare Worker config
 * as the setup page. No header/nav/setup markup exists on this page. */
(() => {
  'use strict';

  /* Buttons, two compact rows: Super hard (after 2), fixed Repeat
   * after 4 / 8 / 12 cards, gradual Repeat (4, then 8, then 16,
   * doubling), then 1, 2, 4, 6, 8, 16, 30 days. No key labels.
   * Keyboard (unlabelled): S = Super hard, Q/W/E = Repeat 4/8/12,
   * R = gradual Repeat, day numbers 1/2/4/6/8, 9 = 16, 0 = 30
   * (3/5/7 keep their old position meanings 4/8/30). */
  const GRADE_DAYS = [1, 2, 4, 6, 8, 16, 30];
  const REPEAT_FIXED = [4, 8, 12];
  const KEY_DAYS = { '1': 1, '2': 2, '3': 4, '4': 4, '5': 8, '6': 6, '7': 30, '8': 8, '9': 16, '0': 30 };
  const KEY_REPEAT_FIXED = { q: 4, w: 8, e: 12 };

  const esc = value => String(value ?? '').replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function gradeButtonsHtml(repeatAfter) {
    return `<div class="review-grades" role="group" aria-label="Choose when this word returns">
              <div class="grade-row grade-row-repeat">
                <button class="grade-btn grade-super" type="button" data-choice="super"><span class="grade-label">Super hard</span><small>after 2</small></button>
                ${REPEAT_FIXED.map(n => `<button class="grade-btn grade-repeat-fixed" type="button" data-choice="repeat-fixed" data-spacing="${n}" aria-label="Repeat after ${n} cards"><span class="grade-label">Repeat ${n}</span><small>after ${n}</small></button>`).join('')}
                <button class="grade-btn grade-repeat" type="button" data-choice="repeat" aria-label="Repeat, spacing grows each time"><span class="grade-label">Repeat ↗</span><small>after ${repeatAfter}</small></button>
              </div>
              <div class="grade-row grade-row-days">
                ${GRADE_DAYS.map(n => `<button class="grade-btn grade-day grade-day-${n}" type="button" data-choice="days" data-days="${n}" aria-label="${n} ${n === 1 ? 'day' : 'days'}"><span class="grade-num">${n}</span><small>${n === 1 ? 'day' : 'days'}</small></button>`).join('')}
              </div>
            </div>`;
  }

  /* Colour the article so gender sticks: der blue, die coral,
   * das mint. Only a leading article is coloured; verbs and
   * adjectives (no article) render plain. */
  function articleHtml(text) {
    const match = String(text ?? '').match(/^(der|die|das)\s+(.+)$/i);
    if (!match) return esc(text);
    const article = match[1].toLowerCase();
    return `<span class="article article-${article}">${esc(match[1])}</span> ${esc(match[2])}`;
  }

  function wordHtml(text, isGerman) {
    return isGerman ? articleHtml(text) : esc(text);
  }

  function selectedEntries(entries, topics) {
    const chosen = new Set(topics || []);
    return entries.filter(entry => entry.topics.some(topic => chosen.has(topic)));
  }

  /* Exported for Node tests (tools/test-session.mjs). */
  if (typeof window !== 'undefined') {
    window.DD_SESSION = { GRADE_DAYS, REPEAT_FIXED, KEY_DAYS, KEY_REPEAT_FIXED, gradeButtonsHtml, articleHtml, selectedEntries };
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

  const params = new URLSearchParams(location.search);
  const listId = params.get('source') === 'list' ? (params.get('id') || 'difficult')
    : params.get('source') === 'difficult' ? 'difficult' : null;
  const difficultMode = !!listId;
  const listMeta = listId && window.DD_LISTS
    ? window.DD_LISTS.visibleLists().find(l => l.id === listId) : null;
  const listName = listMeta ? listMeta.name : 'Difficult';
  const difficultCore = window.DD_DIFFICULT_CORE;
  /* No topics chosen yet: the setup page is where that happens.
     Difficult practice needs no topic selection. */
  if (!difficultMode && (!selection || !selection.topics.length)) {
    location.replace('./review.html');
    return;
  }
  if (!selection) selection = { topics: [], direction: 'en-de', size: 20 };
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
  let mergingDifficult = false;

  function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* storage full/blocked */ }
  }
  function saveSelection() {
    try { localStorage.setItem(SELECTION_KEY, JSON.stringify(selection)); } catch { /* ignore */ }
  }
  function pool() { return selectedEntries(entries, selection.topics); }
  function difficultEntries() {
    const active = new Set(window.DD_LISTS.activeKeys(listId));
    return entries.filter(entry => active.has(srs.keyFor(entry)));
  }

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
      counts: { superHard: 0, repeat: 0, repeatFixed: {}, days: {} },
      repeatCounts: new Map()
    };
  }

  function startSession() {
    let queue;
    if (difficultMode) {
      const map = window.DD_LISTS.memberMap(listId);
      const addedAt = {};
      Object.keys(map).forEach(key => { addedAt[key] = map[key].addedAt || 0; });
      queue = srs.buildDifficultQueue(difficultEntries(), state, { addedAt });
    } else {
      queue = srs.buildQueue(pool(), state, { size: selection.size });
    }
    if (!queue.length) return emptySummary();
    session = newSession(queue);
    card();
  }

  /* Perfekt form for verbs (from german-forms), e.g. "ist gegangen". */
  function perfektFor(entry) {
    if (entry.category !== 'Verbs' || !window.DD_FORMS) return null;
    const perfekt = window.DD_FORMS.conjugateVerb(entry.german).perfekt;
    return perfekt && perfekt !== '—' ? perfekt : null;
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
    const perfekt = session.revealed ? perfektFor(entry) : null;
    const total = session.queue.length;
    const pct = Math.round(((session.index + 1) / total) * 100);
    root.innerHTML = `
      <div class="review-session">
        <div class="session-topbar">
          <button class="session-circle-btn" type="button" data-review="quit" aria-label="End session" title="End session"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>
          <div class="session-heading">
            <strong>${difficultMode ? esc(listName) + ' · ' : ''}${esc(srs.primaryTopic(entry))}</strong>
            <span>${esc(entry.category)}, ${session.index + 1} of ${total}</span>
          </div>
          ${window.DD_DIFFICULT.starHtml(entry, 'session-circle-btn session-star')}
          ${window.DD_LISTS.buttonHtml(entry, 'session-circle-btn session-lists-btn')}
          <button class="session-circle-btn" type="button" data-review="fullscreen" aria-label="Toggle fullscreen" title="Fullscreen"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        </div>
        <div class="session-progress" role="progressbar" aria-label="Review progress" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${session.index + 1}"><span style="width:${pct}%"></span></div>
        <div class="session-card${session.revealed ? ' is-revealed' : ''}">
          ${session.revealed ? `
          <p class="session-prompt-small" ${direction === 'de-en' ? 'lang="de" translate="no"' : ''}>${wordHtml(prompt, direction === 'de-en')}</p>
          <p class="session-word session-answer" ${direction === 'en-de' ? 'lang="de" translate="no"' : ''}>${wordHtml(answer, direction === 'en-de')}</p>
          ${perfekt ? `<p class="session-perfekt" lang="de" translate="no"><span class="session-perfekt-label">Perfekt</span> ${esc(perfekt)} <button class="session-perfekt-listen" type="button" data-review="perfekt-audio" aria-label="Listen to Perfekt form ${esc(perfekt)}"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 9c1.2 1.6 1.2 4.4 0 6M18.5 6.5c2.4 3.2 2.4 7.8 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></p>` : ''}
          <button class="session-listen" type="button" data-review="audio"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 9c1.2 1.6 1.2 4.4 0 6M18.5 6.5c2.4 3.2 2.4 7.8 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg> Listen</button>` : `
          <p class="session-kicker">${direction === 'en-de' ? 'Say it in German' : 'What does it mean in English?'}</p>
          <p class="session-word session-prompt" ${direction === 'de-en' ? 'lang="de" translate="no"' : ''}>${wordHtml(prompt, direction === 'de-en')}</p>`}
        </div>
        <div class="session-below">
          ${session.revealed ? `
          <p class="session-question">When should this word come back?</p>
          ${gradeButtonsHtml(repeatAfter)}` : `
          <p class="session-hint">Say the answer out loud first, then reveal.</p>
          <button class="session-show" type="button" data-review="reveal">Show answer</button>`}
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
    root.querySelector('[data-review=perfekt-audio]')?.addEventListener('click', () => {
      if (perfekt) window.DD_SPEECH.play(perfekt, { rate: 0.9, voice: '' },
        text => { root.querySelector('#session-status').textContent = text; });
    });
    root.querySelectorAll('[data-choice]').forEach(button =>
      button.addEventListener('click', () => choose(button.dataset.choice,
        Number(button.dataset.days || button.dataset.spacing || 0))));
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
    } else if (choice === 'repeat-fixed') {
      if (!REPEAT_FIXED.includes(days)) return;
      state[key] = srs.scheduleRepeat(existing);
      session.counts.repeatFixed[days] = (session.counts.repeatFixed[days] || 0) + 1;
      session.queue = srs.requeueAfter(session.queue, session.index, entry, days);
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
        <div class="session-card session-summary-card">
          <span class="session-summary-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
          <h2>${heading}</h2>
          ${body}
        </div>
        <div class="session-below session-summary-actions">
          <button class="session-show" type="button" data-review="again">${difficultMode ? 'Practice this list again' : 'Review more'}</button>
          <a class="session-back" href="${difficultMode ? './list.html?id=' + encodeURIComponent(listId) : './review.html'}">${difficultMode ? 'Back to ' + esc(listName) + ' list' : 'Back to setup'}</a>
        </div>
        <p class="status session-status" role="status" aria-live="polite" id="session-status"></p>
      </div>`;
  }

  function wireSummary() {
    root.querySelector('[data-review=again]').addEventListener('click', startSession);
  }

  function summary() {
    if (cloudConfig) cloudSync('after session');
    const totals = srs.stats(difficultMode ? difficultEntries() : pool(), state);
    const counts = session ? session.counts
      : { superHard: 0, repeat: 0, repeatFixed: {}, days: {} };
    const fixedSummary = Object.keys(counts.repeatFixed || {}).sort((a, b) => a - b)
      .map(n => `${counts.repeatFixed[n]} Repeat ${n}`).join(' · ');
    const daySummary = Object.keys(counts.days).sort((a, b) => a - b)
      .map(n => `${counts.days[n]} → ${n} ${n === '1' ? 'day' : 'days'}`).join(' · ');
    root.innerHTML = summaryHtml('Session complete', `
          <p><strong>${session ? session.reviewed : 0} cards reviewed</strong> · ${counts.superHard} Super hard · ${counts.repeat} Repeat ↗${fixedSummary ? ' · ' + fixedSummary : ''}${daySummary ? ' · ' + daySummary : ''}.</p>
          <p class="muted">${totals.due} words still due today ${difficultMode ? 'in this list' : 'in your selected topics'} · ${totals.learned} learned so far · ${totals.fresh} new words remaining. Come back tomorrow — the gaps are what make it stick.</p>`);
    session = null;
    wireSummary();
  }

  function emptySummary() {
    session = null;
    root.innerHTML = summaryHtml(difficultMode ? 'No words in this list yet' : 'Nothing due right now', `
          <p class="muted">${difficultMode
            ? 'Add words anywhere on the site — tap the ☰ list button in vocabulary, forms, or during a review — and they will collect here for focused practice.'
            : 'Every word in your selected topics is scheduled for a later day. Pick more topics on the setup page, or come back tomorrow.'}</p>`);
    wireSummary();
  }

  document.addEventListener('keydown', event => {
    if (!session || event.target.matches('input, select, textarea')) return;
    if (!session.revealed && (event.code === 'Space' || event.code === 'Enter')) {
      if (event.target.closest('button')) return;
      event.preventDefault();
      reveal();
    } else if (session.revealed && KEY_DAYS[event.key]) {
      choose('days', KEY_DAYS[event.key]);
    } else if (session.revealed && KEY_REPEAT_FIXED[event.key.toLowerCase()]) {
      choose('repeat-fixed', KEY_REPEAT_FIXED[event.key.toLowerCase()]);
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
      exportedAt: new Date().toISOString(), state, selection,
      difficult: window.DD_DIFFICULT.load(), lists: window.DD_LISTS.load()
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
          if (pulled.data.payload.difficult) {
            const merged = difficultCore.mergeDifficult(
              window.DD_DIFFICULT.load(), pulled.data.payload.difficult);
            mergingDifficult = true;
            window.DD_DIFFICULT.save(merged.map);
            mergingDifficult = false;
            window.DD_DIFFICULT.refreshStars(merged.map);
          }
          if (pulled.data.payload.lists) {
            mergingDifficult = true;
            window.DD_LISTS.save(window.DD_LISTS_CORE.mergeStores(
              window.DD_LISTS.load(), pulled.data.payload.lists));
            mergingDifficult = false;
          }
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

  document.addEventListener('dd-difficult-changed', () => { if (!mergingDifficult) scheduleCloudSync(); });
  document.addEventListener('dd-lists-changed', () => { if (!mergingDifficult) scheduleCloudSync(); });
  startSession();
  if (cloudConfig) cloudSync('page open');
})();
