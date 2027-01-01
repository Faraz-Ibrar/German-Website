/* Central "Difficult words" list: one star toggle used everywhere
 * (vocabulary, forms, session, difficult page). Storage is a map
 *   { "german|english": { addedAt, removedAt } }
 * in localStorage `deutsch-daily-difficult-v1`. Removal keeps a
 * tombstone (removedAt) so cloud sync merges latest-event-wins and a
 * word removed on the phone is not resurrected by the laptop's older
 * copy. Pure helpers are unit-tested in Node; the browser part adds
 * load/save, the star button markup, nav-badge refresh and one
 * delegated click handler for every [data-difficult-toggle]. */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'deutsch-daily-difficult-v1';

  /* Same identity as srs-core keyFor: progress and difficult state
     always refer to the same word record. */
  function keyFor(entry) {
    return (entry.german + '|' + entry.english).toLocaleLowerCase('de');
  }

  function validRecord(record) {
    return !!record && typeof record === 'object' && !Array.isArray(record) &&
      (record.addedAt == null || (typeof record.addedAt === 'number' && isFinite(record.addedAt))) &&
      (record.removedAt == null || (typeof record.removedAt === 'number' && isFinite(record.removedAt)));
  }

  function isActive(record) {
    return !!record && (record.addedAt || 0) > (record.removedAt || 0);
  }

  function activeKeys(map) {
    return Object.keys(map || {}).filter(function (key) { return isActive(map[key]); });
  }

  function count(map) { return activeKeys(map).length; }

  /* Returns a new map with the word added (or tombstoned). */
  function setDifficult(map, key, difficult, now) {
    var out = {};
    Object.keys(map || {}).forEach(function (k) { out[k] = map[k]; });
    var stamp = now == null ? Date.now() : now;
    var record = { addedAt: (out[key] && out[key].addedAt) || 0,
                   removedAt: (out[key] && out[key].removedAt) || 0 };
    if (difficult) record.addedAt = Math.max(stamp, record.removedAt + 1);
    else record.removedAt = Math.max(stamp, record.addedAt + 1);
    out[key] = record;
    return out;
  }

  function toggle(map, key, now) {
    return setDifficult(map, key, !isActive((map || {})[key]), now);
  }

  function clearAll(map, now) {
    var out = map || {};
    activeKeys(out).forEach(function (key) { out = setDifficult(out, key, false, now); });
    return out;
  }

  /* Merge two difficult maps word by word: whichever side has the
     later event (add or remove) wins, so tombstones beat older adds
     and a fresh re-add beats an older tombstone. */
  function mergeDifficult(local, imported) {
    var out = {};
    Object.keys(local || {}).forEach(function (k) { if (validRecord(local[k])) out[k] = local[k]; });
    var added = 0, removed = 0, kept = 0, skipped = 0;
    Object.keys(imported || {}).forEach(function (key) {
      var incoming = imported[key];
      if (!validRecord(incoming)) { skipped++; return; }
      var existing = out[key];
      if (!existing) {
        out[key] = incoming;
        if (isActive(incoming)) added++; else kept++;
        return;
      }
      var tIn = Math.max(incoming.addedAt || 0, incoming.removedAt || 0);
      var tLocal = Math.max(existing.addedAt || 0, existing.removedAt || 0);
      if (tIn > tLocal) {
        var wasActive = isActive(existing);
        out[key] = incoming;
        if (isActive(incoming) && !wasActive) added++;
        else if (!isActive(incoming) && wasActive) removed++;
        else kept++;
      } else kept++;
    });
    return { map: out, added: added, removed: removed, kept: kept, skipped: skipped };
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY, keyFor: keyFor, validRecord: validRecord,
    isActive: isActive, activeKeys: activeKeys, count: count,
    setDifficult: setDifficult, toggle: toggle, clearAll: clearAll,
    mergeDifficult: mergeDifficult
  };
  global.DD_DIFFICULT_CORE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  /* ---- Browser helpers (skipped in Node tests) ---- */
  if (typeof document === 'undefined' || typeof localStorage === 'undefined') return;

  var esc = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  function load() {
    try {
      var parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch (e) { /* start fresh */ }
    return {};
  }

  function save(map) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch (e) { /* blocked */ }
    refreshBadges(map);
    document.dispatchEvent(new CustomEvent('dd-difficult-changed', { detail: { map: map } }));
  }

  function has(key) { return isActive(load()[key]); }

  var STAR_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
    '<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z" ' +
    'fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';

  /* Star toggle for a vocab entry. Filled + aria-pressed when the
     word is in the difficult list. */
  function starHtml(entry, extraClass) {
    var key = keyFor(entry);
    var active = has(key);
    return '<button class="difficult-star' + (extraClass ? ' ' + extraClass : '') +
      (active ? ' is-difficult' : '') + '" type="button" data-difficult-toggle="' + esc(key) +
      '" data-difficult-german="' + esc(entry.german) + '" aria-pressed="' + active +
      '" aria-label="' + (active ? 'Remove ' : 'Add ') + esc(entry.german) +
      (active ? ' from' : ' to') + ' difficult words" title="' +
      (active ? 'In your difficult list — tap to remove' : 'Add to difficult words') +
      '">' + STAR_SVG + '</button>';
  }

  function refreshBadges(map) {
    var n = count(map || load());
    document.querySelectorAll('[data-difficult-badge]').forEach(function (badge) {
      badge.textContent = n;
      badge.hidden = n === 0;
    });
    document.querySelectorAll('[data-difficult-count]').forEach(function (el) {
      el.textContent = n;
    });
  }

  function refreshStars(map) {
    document.querySelectorAll('[data-difficult-toggle]').forEach(function (button) {
      var active = isActive((map || load())[button.dataset.difficultToggle]);
      var german = button.dataset.difficultGerman || 'this word';
      button.classList.toggle('is-difficult', active);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', (active ? 'Remove ' : 'Add ') + german +
        (active ? ' from' : ' to') + ' difficult words');
      button.title = active ? 'In your difficult list — tap to remove' : 'Add to difficult words';
    });
  }

  /* One delegated handler for every star on every page. Pages that
     render their own list (difficult.html, session) listen for
     dd-difficult-changed to re-render. */
  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-difficult-toggle]');
    if (!button) return;
    var map = toggle(load(), button.dataset.difficultToggle);
    save(map);
    refreshStars(map);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { refreshBadges(); });
  } else refreshBadges();

  global.DD_DIFFICULT = {
    load: load, save: save, has: has, starHtml: starHtml,
    refreshBadges: refreshBadges, refreshStars: refreshStars,
    keyFor: keyFor, count: function () { return count(load()); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
