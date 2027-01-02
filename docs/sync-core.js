/* Cloud-sync helpers shared by the review page and Node tests.
 * Pure functions, no DOM. Browser: window.DD_SYNC. Node: module.exports. */
(function (global) {
  'use strict';

  /* Unambiguous alphabet: no 0/O, 1/I/L confusion when typing on a phone. */
  var CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  var CODE_GROUPS = 5;
  var CODE_GROUP_SIZE = 4;
  var MIN_CODE_LENGTH = 12;
  var MAX_PAYLOAD_BYTES = 1024 * 1024;

  /* Generate a readable private sync code like K7QX-3MNP-9RTW-4HJD-8FGB.
   * `randomBytes(n)` must return n cryptographically random bytes
   * (Uint8Array); in the browser pass crypto.getRandomValues output.
   * Rejection sampling avoids modulo bias. */
  function generateSyncCode(randomBytes) {
    var total = CODE_GROUPS * CODE_GROUP_SIZE;
    var limit = Math.floor(256 / CODE_ALPHABET.length) * CODE_ALPHABET.length;
    var chars = [];
    while (chars.length < total) {
      var bytes = randomBytes(total * 2);
      for (var i = 0; i < bytes.length && chars.length < total; i++) {
        if (bytes[i] < limit) chars.push(CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]);
      }
    }
    var groups = [];
    for (var g = 0; g < CODE_GROUPS; g++) {
      groups.push(chars.slice(g * CODE_GROUP_SIZE, (g + 1) * CODE_GROUP_SIZE).join(''));
    }
    return groups.join('-');
  }

  function normalizeSyncCode(code) {
    return String(code == null ? '' : code).trim().toUpperCase().replace(/\s+/g, '');
  }

  /* Returns null when valid, otherwise a plain-words problem. */
  function syncCodeProblem(code) {
    var normalized = normalizeSyncCode(code);
    if (!normalized) return 'Enter a sync code first.';
    if (normalized.replace(/-/g, '').length < MIN_CODE_LENGTH) {
      return 'That sync code is too short — it needs at least ' + MIN_CODE_LENGTH +
        ' characters. Use “Generate my sync code” to make a strong one.';
    }
    if (!/^[A-Z0-9-]+$/.test(normalized)) {
      return 'Sync codes can only contain letters, numbers and dashes.';
    }
    return null;
  }

  /* Returns {url} normalized (no trailing slash) or {error}. */
  function validateWorkerUrl(raw) {
    var text = String(raw == null ? '' : raw).trim();
    if (!text) return { error: 'Paste your Worker URL first (it looks like https://deutsch-daily-sync.your-name.workers.dev).' };
    var parsed;
    try { parsed = new URL(text); } catch { return { error: 'That Worker URL does not look like a web address. Copy it again from Cloudflare.' }; }
    var local = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) {
      return { error: 'The Worker URL must start with https:// so your sync code travels encrypted.' };
    }
    return { url: (parsed.origin + parsed.pathname).replace(/\/+$/, '') };
  }

  /* The progress payload is exactly the manual-export object:
   * {app:'deutsch-daily-srs', version:1, exportedAt, state:{...}, selection:{...},
   * difficult:{key:{addedAt,removedAt}}} — difficult is optional so
   * payloads from older versions still validate.
   * Returns null when valid, otherwise a plain-words problem. */
  function progressPayloadProblem(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return 'Progress data is missing or damaged.';
    }
    if (payload.app !== 'deutsch-daily-srs') return 'That data is not Deutsch Daily review progress.';
    if (!payload.state || typeof payload.state !== 'object' || Array.isArray(payload.state)) {
      return 'Progress data has no word records.';
    }
    var keys = Object.keys(payload.state);
    if (keys.length > 20000) return 'Progress data has too many word records.';
    for (var i = 0; i < keys.length; i++) {
      var card = payload.state[keys[i]];
      if (!card || typeof card !== 'object' || Array.isArray(card)) {
        return 'Progress data contains a damaged word record.';
      }
    }
    if (payload.difficult != null) {
      if (typeof payload.difficult !== 'object' || Array.isArray(payload.difficult)) {
        return 'Progress data has a damaged difficult-words list.';
      }
      var difficultKeys = Object.keys(payload.difficult);
      if (difficultKeys.length > 20000) return 'Progress data has too many difficult words.';
      for (var d = 0; d < difficultKeys.length; d++) {
        var record = payload.difficult[difficultKeys[d]];
        if (!record || typeof record !== 'object' || Array.isArray(record) ||
            (record.addedAt != null && typeof record.addedAt !== 'number') ||
            (record.removedAt != null && typeof record.removedAt !== 'number')) {
          return 'Progress data contains a damaged difficult-word record.';
        }
      }
    }
    if (payload.lists != null) {
      if (typeof payload.lists !== 'object' || Array.isArray(payload.lists) ||
          !payload.lists.lists || typeof payload.lists.lists !== 'object' ||
          !payload.lists.members || typeof payload.lists.members !== 'object') {
        return 'Progress data has damaged word lists.';
      }
      if (Object.keys(payload.lists.lists).length > 500) return 'Progress data has too many lists.';
    }
    if (payload.selection != null &&
        (typeof payload.selection !== 'object' || Array.isArray(payload.selection))) {
      return 'Progress data has damaged settings.';
    }
    var bytes;
    try { bytes = JSON.stringify(payload).length; } catch { return 'Progress data could not be read.'; }
    if (bytes > MAX_PAYLOAD_BYTES) return 'Progress data is too large to sync (over 1 MB).';
    return null;
  }

  var api = {
    CODE_ALPHABET: CODE_ALPHABET, MIN_CODE_LENGTH: MIN_CODE_LENGTH,
    MAX_PAYLOAD_BYTES: MAX_PAYLOAD_BYTES,
    generateSyncCode: generateSyncCode, normalizeSyncCode: normalizeSyncCode,
    syncCodeProblem: syncCodeProblem, validateWorkerUrl: validateWorkerUrl,
    progressPayloadProblem: progressPayloadProblem
  };
  global.DD_SYNC = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
