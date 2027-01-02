/* Cloud sync for lists pages: same Worker payload as review/session,
 * now also carrying `lists`. Pull -> merge (state, difficult, lists,
 * latest-event-wins) -> push. Offline-safe. */
(() => {
  'use strict';
  const STATE_KEY = 'deutsch-daily-srs-v1', SELECTION_KEY = 'deutsch-daily-srs-selection-v1',
    CLOUD_KEY = 'deutsch-daily-cloud-sync-v1';
  let config = null;
  try { const p = JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null');
    if (p && p.url && p.code) config = p; } catch { /* not connected */ }
  let merging = false, timer = null, running = false;
  function payload() {
    let state = {}, selection = null;
    try { state = JSON.parse(localStorage.getItem(STATE_KEY) || '{}'); } catch { /* none */ }
    try { selection = JSON.parse(localStorage.getItem(SELECTION_KEY) || 'null'); } catch { /* none */ }
    return { app: 'deutsch-daily-srs', version: 1, exportedAt: new Date().toISOString(),
      state, selection, difficult: window.DD_DIFFICULT.load(), lists: window.DD_LISTS.load() };
  }
  async function sync() {
    if (!config || running) return; running = true;
    try {
      const headers = { 'X-Sync-Code': window.DD_SYNC.normalizeSyncCode(config.code) };
      const pulled = await fetch(config.url + '/progress', { headers });
      if (pulled.status === 200) {
        const data = await pulled.json().catch(() => null);
        if (data && data.payload && !window.DD_SYNC.progressPayloadProblem(data.payload)) {
          let state = {};
          try { state = JSON.parse(localStorage.getItem(STATE_KEY) || '{}'); } catch { /* none */ }
          state = window.DD_SRS.mergeStates(state, data.payload.state).state;
          try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
          merging = true;
          if (data.payload.difficult) window.DD_DIFFICULT.save(
            window.DD_DIFFICULT_CORE.mergeDifficult(window.DD_DIFFICULT.load(), data.payload.difficult).map);
          if (data.payload.lists) window.DD_LISTS.save(
            window.DD_LISTS_CORE.mergeStores(window.DD_LISTS.load(), data.payload.lists));
          merging = false;
        }
      } else if (pulled.status !== 404) return;
      await fetch(config.url + '/progress', { method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload: payload() }) });
    } catch { /* offline: local lists safe, next visit resyncs */ }
    finally { running = false; }
  }
  function schedule() { if (!config || merging) return; clearTimeout(timer); timer = setTimeout(sync, 3000); }
  document.addEventListener('dd-lists-changed', schedule);
  document.addEventListener('dd-difficult-changed', schedule);
  window.DD_LISTS_SYNC = { start: sync, sync, payload };
})();
