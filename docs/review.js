/* Review setup page (review.html): topic selection, direction, size,
 * stats and sync. Starting a session navigates to session.html, the
 * standalone Anki-style card page (session.js). */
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
          <a class="btn" href="./session.html?source=difficult">★ Practice difficult words (<span data-difficult-count>0</span>)</a>
          <a class="btn" href="./lists.html">My lists</a>
          <a class="btn" href="./vocabulary.html">Back to vocabulary</a>
        </div>
      </form>`;
    window.DD_DIFFICULT.refreshBadges();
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
      if (!selectedEntries().length) return;
      saveSelection();
      /* The session is its own clean page: only the card, Anki style. */
      location.href = './session.html';
    });
  }

  /* ---- Manual sync bridge (export / import) ---- */
  const syncStatus = document.querySelector('#sync-status');
  function setSyncStatus(text) { if (syncStatus) syncStatus.textContent = text; }
  function progressPayload() {
    return {
      app: 'deutsch-daily-srs', version: 1,
      exportedAt: new Date().toISOString(), state, selection,
      difficult: window.DD_DIFFICULT.load(), lists: window.DD_LISTS.load()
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
    let difficultNote = '';
    if (parsed.difficult && typeof parsed.difficult === 'object') {
      const merged = window.DD_DIFFICULT_CORE.mergeDifficult(
        window.DD_DIFFICULT.load(), parsed.difficult);
      window.DD_DIFFICULT.save(merged.map);
      difficultNote = ` Difficult list merged: ${merged.added} added, ${merged.removed} removed.`;
    }
    if (parsed.lists && typeof parsed.lists === 'object') {
      window.DD_LISTS.save(window.DD_LISTS_CORE.mergeStores(window.DD_LISTS.load(), parsed.lists));
      difficultNote += ' Lists merged.';
    }
    if (parsed.selection && Array.isArray(parsed.selection.topics)) {
      selection.topics = [...new Set([...selection.topics, ...parsed.selection.topics])];
      saveSelection();
    }
    setSyncStatus('Imported: ' + result.added + ' new words added, ' + result.updated +
      ' updated, ' + result.kept + ' kept as-is on this device' +
      (result.skipped ? ', ' + result.skipped + ' invalid records skipped' : '') + '.' + difficultNote);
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
  let mergingDifficult = false;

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
        if (pulled.data.payload.lists) {
          mergingDifficult = true;
          window.DD_LISTS.save(window.DD_LISTS_CORE.mergeStores(
            window.DD_LISTS.load(), pulled.data.payload.lists));
          mergingDifficult = false;
        }
        if (pulled.data.payload.difficult) {
          mergingDifficult = true;
          window.DD_DIFFICULT.save(window.DD_DIFFICULT_CORE.mergeDifficult(
            window.DD_DIFFICULT.load(), pulled.data.payload.difficult).map);
          mergingDifficult = false;
        }
        const remoteTopics = pulled.data.payload.selection &&
          Array.isArray(pulled.data.payload.selection.topics)
          ? pulled.data.payload.selection.topics : [];
        if (remoteTopics.length) {
          selection.topics = [...new Set([...selection.topics, ...remoteTopics])];
          saveSelection();
        }
        counts = ' Merged: ' + result.added + ' new, ' + result.updated +
          ' updated, ' + result.kept + ' kept from this device.';
        setup();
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

  document.addEventListener('dd-difficult-changed', () => {
    window.DD_DIFFICULT.refreshBadges();
    if (!mergingDifficult && cloudConfig) {
      cloudDirty = true;
      clearTimeout(cloudSyncTimer);
      cloudSyncTimer = setTimeout(() => cloudSync('difficult list'), 3000);
    }
  });
  reflectCloudConfig();
  setup();
  if (cloudConfig) cloudSync('page open');
})();
