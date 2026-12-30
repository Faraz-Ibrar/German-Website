(() => {
  'use strict';
  const entries = window.DD_VOCAB_ENTRIES;
  const srs = window.DD_SRS;
  const root = document.querySelector('#review-root');
  const STATE_KEY = 'deutsch-daily-srs-v1';
  const SELECTION_KEY = 'deutsch-daily-srs-selection-v1';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let state = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
    if (parsed && typeof parsed === 'object') state = parsed;
  } catch { /* start fresh */ }
  let selection = null;
  try {
    const parsed = JSON.parse(localStorage.getItem(SELECTION_KEY) || 'null');
    if (parsed && Array.isArray(parsed.topics)) selection = parsed;
  } catch { /* start fresh */ }
  if (!selection) selection = { topics: [], direction: 'en-de', size: 20 };

  const topicNames = window.DD_VOCAB_TOPIC_NAMES;
  let session = null;
  let focusView = 'setup'; /* 'setup' | 'card' | 'summary' */

  /* Focus (Anki-like) session view: only the card on screen. The URL
   * hash becomes #session so it feels like its own page and the
   * browser Back button returns to the setup view. */
  function enterFocus(pushHistory) {
    document.body.classList.add('session-active');
    if (pushHistory && location.hash !== '#session') {
      history.pushState({ reviewSession: true }, '', '#session');
    }
    window.scrollTo(0, 0);
  }
  function exitFocus() {
    focusView = 'setup';
    document.body.classList.remove('session-active');
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (location.hash === '#session') {
      history.replaceState(null, '', location.pathname + location.search);
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener('popstate', () => {
    if (focusView !== 'setup' && location.hash !== '#session') {
      /* Browser Back from a session: progress is already saved after
       * every grade, so just return to the setup view. */
      session = null;
      exitFocus();
      setup();
    }
  });
  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {
        const el = root.querySelector('#review-status');
        if (el) el.textContent = 'Fullscreen is not available in this browser.';
      });
    }
  }

  function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* storage full/blocked */ }
  }
  function saveSelection() {
    try { localStorage.setItem(SELECTION_KEY, JSON.stringify(selection)); } catch { /* ignore */ }
  }
  function selectedEntries() {
    const chosen = new Set(selection.topics);
    return entries.filter(entry => entry.topics.some(topic => chosen.has(topic)));
  }
  function topicStats(name) {
    return srs.stats(entries.filter(e => e.topics.includes(name)), state);
  }

  function setup() {
    session = null;
    if (focusView !== 'setup') exitFocus();
    focusView = 'setup';
    const pool = selectedEntries();
    const totals = srs.stats(pool, state);
    const checkboxes = topicNames.map(name => {
      const s = topicStats(name);
      const checked = selection.topics.includes(name) ? 'checked' : '';
      const due = s.due ? ` · <strong>${s.due} due</strong>` : '';
      return `<label class="picker-row review-topic"><input type="checkbox" name="topic" value="${esc(name)}" ${checked}>` +
        `<span>${esc(name)}<small>${s.total} words · ${s.learned} learned${due}</small></span></label>`;
    }).join('');
    root.innerHTML = `
      <form id="review-setup" class="stack">
        <fieldset class="topic-choices review-topics">
          <legend>Topics you have done</legend>
          <div class="actions">
            <button class="btn" type="button" data-select="all">Select all</button>
            <button class="btn" type="button" data-select="none">Select none</button>
          </div>
          <div class="review-topic-grid">${checkboxes}</div>
        </fieldset>
        <div class="topic-controls">
          <label>Direction
            <select name="direction">
              <option value="en-de" ${selection.direction === 'en-de' ? 'selected' : ''}>English → German</option>
              <option value="de-en" ${selection.direction === 'de-en' ? 'selected' : ''}>German → English</option>
              <option value="mixed" ${selection.direction === 'mixed' ? 'selected' : ''}>Mixed both ways</option>
            </select>
          </label>
          <label>Session size
            <select name="size">
              ${[10, 20, 30, 50, 100, 200, 500, 1000].map(n => `<option value="${n}" ${selection.size === n ? 'selected' : ''}>${n} cards</option>`).join('')}
              <option value="all" ${selection.size === 'all' ? 'selected' : ''}>All selected words</option>
            </select>
          </label>
        </div>
        <p class="muted" role="status" id="review-summary">${pool.length
          ? `${pool.length} words in the selected topics · <strong>${totals.due} due today</strong> · ${totals.learned} learned · ${totals.fresh} new. Due words come first.`
          : 'Select at least one topic to start.'}</p>
        <div class="actions">
          <button class="btn primary" type="submit" ${pool.length ? '' : 'disabled'}>Start review</button>
          <a class="btn" href="./vocabulary.html">Back to vocabulary</a>
        </div>
      </form>`;
    const form = root.querySelector('form');
    form.addEventListener('change', () => {
      selection.topics = [...form.querySelectorAll('input[name=topic]:checked')].map(input => input.value);
      selection.direction = form.direction.value;
      selection.size = form.size.value === 'all' ? 'all' : Number(form.size.value);
      saveSelection();
      const poolNow = selectedEntries();
      const totalsNow = srs.stats(poolNow, state);
      root.querySelector('#review-summary').innerHTML = poolNow.length
        ? `${poolNow.length} words in the selected topics · <strong>${totalsNow.due} due today</strong> · ${totalsNow.learned} learned · ${totalsNow.fresh} new. Due words come first.`
        : 'Select at least one topic to start.';
      form.querySelector('[type=submit]').disabled = !poolNow.length;
    });
    form.querySelector('[data-select=all]').addEventListener('click', () => {
      selection.topics = [...topicNames]; saveSelection(); setup();
    });
    form.querySelector('[data-select=none]').addEventListener('click', () => {
      selection.topics = []; saveSelection(); setup();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const queue = srs.buildQueue(selectedEntries(), state, { size: selection.size });
      if (!queue.length) return;
      session = newSession(queue);
      enterFocus(true);
      card();
    });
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
      counts: { superHard: 0, repeat: 0, days: {} },
      repeatCounts: new Map()
    };
  }

  function card() {
    focusView = 'card';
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
            <p class="muted small">When should this word come back? Keys: S = Super hard, R = Repeat, 1–8 = days.</p>
            <div class="review-grades" role="group" aria-label="Choose when this word returns">
              <button class="btn grade-super" type="button" data-choice="super">Super hard<small>after 2 cards + tomorrow</small></button>
              <button class="btn grade-repeat" type="button" data-choice="repeat">Repeat<small>after ${repeatAfter} cards + tomorrow</small></button>
              ${[1,2,3,4,5,6,7,8].map(n => `<button class="btn grade-day grade-day-${n}" type="button" data-choice="days" data-days="${n}">${n} ${n === 1 ? 'day' : 'days'}<small>key ${n}</small></button>`).join('')}
            </div>
          </div>` : `
          <div class="actions">
            <button class="btn primary" type="button" data-review="reveal">Show answer</button>
          </div>
          <p class="muted small">Say the answer out loud first, then reveal. Press Space to reveal.</p>`}
        </div>
        <p class="status session-status" role="status" aria-live="polite" id="review-status"></p>
      </div>`;
    root.querySelector('[data-review=quit]').addEventListener('click', summary);
    root.querySelector('[data-review=fullscreen]')?.addEventListener('click', toggleFullscreen);
    root.querySelector('[data-review=reveal]')?.addEventListener('click', reveal);
    root.querySelector('[data-review=audio]')?.addEventListener('click', () => {
      window.DD_SPEECH.play(entry.german, { rate: 0.9, voice: '' },
        text => { root.querySelector('#review-status').textContent = text; });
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
    session.reviewed += 1;
    if (choice === 'days') {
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
    saveState();
    scheduleCloudSync();
    session.index += 1;
    session.revealed = false;
    card();
  }

  function summary() {
    focusView = 'summary';
    if (cloudConfig) cloudSync('after session');
    const totals = srs.stats(selectedEntries(), state);
    const counts = session ? session.counts : { superHard: 0, repeat: 0, days: {} };
    const daySummary = Object.keys(counts.days).sort((a, b) => a - b)
      .map(n => `${counts.days[n]} → ${n} ${n === '1' ? 'day' : 'days'}`).join(' · ');
    root.innerHTML = `
      <div class="topic-result stack review-summary">
        <h2>Session complete</h2>
        <p><strong>${session ? session.reviewed : 0} cards reviewed</strong> · ${counts.superHard} Super hard · ${counts.repeat} Repeat${daySummary ? ' · ' + daySummary : ''}.</p>
        <p class="muted">${totals.due} words still due today in your selected topics · ${totals.learned} learned so far · ${totals.fresh} new words remaining. Come back tomorrow — the gaps are what make it stick.</p>
        <div class="actions">
          <button class="btn primary" type="button" data-review="again">Review more</button>
          <button class="btn" type="button" data-review="setup">Change topics</button>
          <a class="btn" href="./vocabulary.html">Back to vocabulary</a>
        </div>
      </div>`;
    root.querySelector('[data-review=again]').addEventListener('click', () => {
      const queue = srs.buildQueue(selectedEntries(), state, { size: selection.size });
      if (!queue.length) return setup();
      session = newSession(queue);
      card();
    });
    root.querySelector('[data-review=setup]').addEventListener('click', setup);
  }

  document.addEventListener('keydown', event => {
    if (!session || event.target.matches('input, select, textarea')) return;
    if (!session.revealed && (event.code === 'Space' || event.code === 'Enter')) {
      if (event.target.closest('button')) return;
      event.preventDefault();
      reveal();
    } else if (session.revealed && /^[1-8]$/.test(event.key)) {
      choose('days', Number(event.key));
    } else if (session.revealed && (event.key === 'r' || event.key === 'R')) {
      choose('repeat');
    } else if (session.revealed && (event.key === 's' || event.key === 'S')) {
      choose('super');
    }
  });

  /* ---- Manual sync bridge (export / import) ---- */
  const syncStatus = document.querySelector('#sync-status');
  function setSyncStatus(text) { if (syncStatus) syncStatus.textContent = text; }
  function progressPayload() {
    return {
      app: 'deutsch-daily-srs', version: 1,
      exportedAt: new Date().toISOString(), state, selection
    };
  }
  function exportPayload() {
    return JSON.stringify(progressPayload());
  }
  document.querySelector('#sync-export')?.addEventListener('click', () => {
    const blob = new Blob([exportPayload()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'deutsch-daily-review-progress.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSyncStatus('Progress downloaded. Import that file on your other device.');
  });
  document.querySelector('#sync-copy')?.addEventListener('click', async () => {
    const code = exportPayload();
    const box = document.querySelector('#sync-code');
    try {
      await navigator.clipboard.writeText(code);
      setSyncStatus('Sync code copied. Paste it into Import on your other device.');
    } catch {
      if (box) { box.value = code; box.select(); }
      setSyncStatus('Copy was blocked by the browser — the code is in the box below, copy it manually.');
    }
  });
  function importFromText(text, sourceLabel) {
    let parsed;
    try { parsed = JSON.parse(text); } catch {
      setSyncStatus('That ' + sourceLabel + ' is not valid sync data. Nothing was changed.');
      return;
    }
    const incoming = parsed && parsed.app === 'deutsch-daily-srs' ? parsed.state
      : (parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null);
    if (!incoming || typeof incoming !== 'object') {
      setSyncStatus('That ' + sourceLabel + ' does not contain review progress. Nothing was changed.');
      return;
    }
    const wordCount = Object.keys(incoming).length;
    if (!wordCount) { setSyncStatus('That ' + sourceLabel + ' is empty. Nothing was changed.'); return; }
    if (!confirm('Import ' + wordCount + ' word records from ' + sourceLabel +
      '? They will be merged with this device — for each word, the later review wins.')) return;
    const result = srs.mergeStates(state, incoming);
    state = result.state;
    saveState();
    if (parsed.selection && Array.isArray(parsed.selection.topics)) {
      selection.topics = [...new Set([...selection.topics, ...parsed.selection.topics])];
      saveSelection();
    }
    setSyncStatus('Imported: ' + result.added + ' new words added, ' + result.updated +
      ' updated, ' + result.kept + ' kept as-is on this device' +
      (result.skipped ? ', ' + result.skipped + ' invalid records skipped' : '') + '.');
    setup();
  }
  const fileInput = document.querySelector('#sync-import-file');
  document.querySelector('#sync-import-file-btn')?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    file.text().then(text => importFromText(text, 'file'))
      .catch(() => setSyncStatus('Could not read that file. Nothing was changed.'));
    fileInput.value = '';
  });
  document.querySelector('#sync-import-code')?.addEventListener('click', () => {
    const box = document.querySelector('#sync-code');
    const text = box ? box.value.trim() : '';
    if (!text) { setSyncStatus('Paste a sync code first.'); return; }
    importFromText(text, 'pasted code');
  });

  /* ---- Automatic cloud sync (private code + own Cloudflare Worker) ----
   * Pull remote -> merge word by word (later review wins) -> save local
   * -> push merged back. Sync never blocks studying: failures only set
   * a status line, local progress is always kept. */
  const syncCore = window.DD_SYNC;
  const CLOUD_KEY = 'deutsch-daily-cloud-sync-v1';
  const cloudUrlInput = document.querySelector('#cloud-url');
  const cloudCodeInput = document.querySelector('#cloud-code');
  const cloudStatus = document.querySelector('#cloud-status');
  const cloudDisconnectBtn = document.querySelector('#cloud-disconnect');
  let cloudConfig = null;
  try {
    const parsed = JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null');
    if (parsed && parsed.url && parsed.code) cloudConfig = parsed;
  } catch { /* not connected */ }
  let cloudSyncTimer = null;
  let cloudSyncRunning = false;
  let cloudDirty = false;

  function setCloudStatus(text) { if (cloudStatus) cloudStatus.textContent = text; }
  function saveCloudConfig() {
    try {
      if (cloudConfig) localStorage.setItem(CLOUD_KEY, JSON.stringify(cloudConfig));
      else localStorage.removeItem(CLOUD_KEY);
    } catch { /* storage blocked */ }
    if (cloudDisconnectBtn) cloudDisconnectBtn.hidden = !cloudConfig;
  }
  function lastSyncedText() {
    if (!cloudConfig || !cloudConfig.lastSyncedAt) return '';
    return ' Last synced ' + new Date(cloudConfig.lastSyncedAt).toLocaleString() + '.';
  }
  function reflectCloudConfig() {
    if (cloudConfig) {
      if (cloudUrlInput) cloudUrlInput.value = cloudConfig.url;
      if (cloudCodeInput) cloudCodeInput.value = cloudConfig.code;
      setCloudStatus('Connected to your Worker. Progress syncs automatically.' + lastSyncedText());
    }
    saveCloudConfig();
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

  function plainSyncError(error) {
    if (error && error.name === 'TypeError') {
      return 'Could not reach your Worker — check the Worker URL and your internet. ' +
        'Your progress is safe on this device and will sync later.';
    }
    return 'Sync failed (' + (error && error.message ? error.message : 'unknown error') +
      '). Your progress is safe on this device.';
  }

  async function cloudSync(reason) {
    if (!cloudConfig || cloudSyncRunning) return;
    cloudSyncRunning = true;
    try {
      const pulled = await cloudFetch('GET');
      let counts = '';
      if (pulled.status === 200 && pulled.data && pulled.data.payload) {
        const problem = syncCore.progressPayloadProblem(pulled.data.payload);
        if (problem) throw new Error('cloud copy is damaged: ' + problem);
        const result = srs.mergeStates(state, pulled.data.payload.state);
        state = result.state;
        saveState();
        const remoteTopics = pulled.data.payload.selection &&
          Array.isArray(pulled.data.payload.selection.topics)
          ? pulled.data.payload.selection.topics : [];
        if (remoteTopics.length) {
          selection.topics = [...new Set([...selection.topics, ...remoteTopics])];
          saveSelection();
        }
        counts = ' Merged: ' + result.added + ' new, ' + result.updated +
          ' updated, ' + result.kept + ' kept from this device.';
        if (!session) setup();
      } else if (pulled.status === 404) {
        counts = ' First sync for this code — uploading this device’s progress.';
      } else if (pulled.status === 400) {
        throw new Error('the Worker rejected the sync code — check it matches on both devices');
      } else {
        throw new Error('Worker replied ' + pulled.status +
          (pulled.data && pulled.data.error ? ' (' + pulled.data.error + ')' : ''));
      }
      const pushed = await cloudFetch('PUT', { payload: progressPayload() });
      if (pushed.status !== 200) {
        throw new Error('upload failed, Worker replied ' + pushed.status +
          (pushed.data && pushed.data.error ? ' (' + pushed.data.error + ')' : ''));
      }
      cloudDirty = false;
      cloudConfig.lastSyncedAt = new Date().toISOString();
      saveCloudConfig();
      setCloudStatus('Synced ✓ (' + reason + ').' + counts + lastSyncedText());
    } catch (error) {
      setCloudStatus(plainSyncError(error));
    } finally {
      cloudSyncRunning = false;
    }
  }

  /* After grading, wait for a pause instead of syncing every card. */
  function scheduleCloudSync() {
    if (!cloudConfig) return;
    cloudDirty = true;
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => cloudSync('auto'), 5000);
  }

  /* Leaving the page: best-effort push of local progress (keepalive
   * lets the request finish after the tab closes). Pull/merge happens
   * next visit, and merge rules protect newer records either way. */
  function pushOnLeave() {
    if (!cloudConfig || !cloudDirty) return;
    cloudDirty = false;
    cloudFetch('PUT', { payload: progressPayload() }, true).catch(() => { /* next visit resyncs */ });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') pushOnLeave();
  });
  window.addEventListener('pagehide', pushOnLeave);

  document.querySelector('#cloud-generate')?.addEventListener('click', () => {
    const code = syncCore.generateSyncCode(n => crypto.getRandomValues(new Uint8Array(n)));
    if (cloudCodeInput) { cloudCodeInput.value = code; cloudCodeInput.select(); }
    setCloudStatus('New sync code generated: ' + code +
      ' — write it down somewhere safe. It is the password to your progress. ' +
      'Use the exact same code on your phone.');
  });

  document.querySelector('#cloud-connect')?.addEventListener('click', async () => {
    const urlCheck = syncCore.validateWorkerUrl(cloudUrlInput ? cloudUrlInput.value : '');
    if (urlCheck.error) { setCloudStatus(urlCheck.error); return; }
    const code = syncCore.normalizeSyncCode(cloudCodeInput ? cloudCodeInput.value : '');
    const codeProblem = syncCore.syncCodeProblem(code);
    if (codeProblem) { setCloudStatus(codeProblem); return; }
    cloudConfig = { url: urlCheck.url, code, lastSyncedAt: null };
    saveCloudConfig();
    setCloudStatus('Connecting to your Worker…');
    await cloudSync('connect');
  });

  cloudDisconnectBtn?.addEventListener('click', () => {
    cloudConfig = null;
    cloudDirty = false;
    clearTimeout(cloudSyncTimer);
    saveCloudConfig();
    if (cloudCodeInput) cloudCodeInput.value = '';
    setCloudStatus('Disconnected on this device. Your progress stays here and in the cloud; ' +
      'reconnect with the same URL and code any time.');
  });

  reflectCloudConfig();
  if (location.hash === '#session') {
    history.replaceState(null, '', location.pathname + location.search);
  }
  setup();
  if (cloudConfig) cloudSync('page open');
})();
