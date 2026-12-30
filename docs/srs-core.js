/* Spaced-repetition core: SM-2-style scheduling + interleaved queue
 * building. Pure functions, no DOM, so they can be unit-tested in Node.
 * Browser: window.DD_SRS. Node: module.exports. */
(function (global) {
  'use strict';

  var DAY = 24 * 60 * 60 * 1000;

  function dayStart(time) {
    var date = new Date(time == null ? Date.now() : time);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
  }

  function keyFor(entry) {
    return (entry.german + '|' + entry.english).toLocaleLowerCase('de');
  }

  function newCard() {
    return { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: 0, last: 0, updatedAt: 0 };
  }

  /* Grade a card: 0 Again, 1 Hard, 2 Good, 3 Easy.
     Returns a new card state; `interval` is in days.
     Again requeues inside the session (handled by the caller) and the
     card becomes due again tomorrow. */
  function grade(card, quality, now) {
    var today = dayStart(now);
    var next = {
      ease: card.ease, interval: card.interval, reps: card.reps,
      lapses: card.lapses, due: card.due, last: today,
      updatedAt: now == null ? Date.now() : now
    };
    if (quality === 0) {
      next.lapses += 1;
      next.reps = 0;
      next.interval = 1;
      next.ease = Math.max(1.3, card.ease - 0.2);
    } else if (quality === 1) {
      next.interval = card.reps === 0 ? 1 : Math.max(1, Math.round(card.interval * 1.2));
      next.reps += 1;
      next.ease = Math.max(1.3, card.ease - 0.15);
    } else if (quality === 2) {
      next.interval = card.reps === 0 ? 1 : card.reps === 1 ? 3 : Math.round(card.interval * card.ease);
      next.reps += 1;
    } else {
      next.interval = card.reps === 0 ? 4 : Math.round(card.interval * card.ease * 1.3);
      next.reps += 1;
      next.ease = Math.min(2.8, card.ease + 0.15);
    }
    next.interval = Math.max(1, next.interval);
    next.due = today + next.interval * DAY;
    return next;
  }


  /* --- Day-button scheduling (current review UI) ---
     The learner chooses exactly when a word returns: 1-8 days, Repeat
     (again this session, and tomorrow), or Super hard (again after
     2 cards, and tomorrow). Old SM-2 state keeps working because the
     record shape is unchanged apart from the added updatedAt stamp. */
  function scheduleDays(card, days, now) {
    var today = dayStart(now);
    var n = Math.max(1, Math.min(30, Math.round(days) || 1));
    return {
      ease: card.ease || 2.5, interval: n, reps: (card.reps || 0) + 1,
      lapses: card.lapses || 0, due: today + n * DAY, last: today,
      updatedAt: now == null ? Date.now() : now
    };
  }

  function scheduleRepeat(card, now) {
    var today = dayStart(now);
    return {
      ease: card.ease || 2.5, interval: 1, reps: card.reps || 0,
      lapses: (card.lapses || 0) + 1, due: today + DAY, last: today,
      updatedAt: now == null ? Date.now() : now
    };
  }

  /* Repeat spacing doubles: after 4 cards, then 8, then 16, ... */
  function repeatSpacing(repeatCount) {
    return 4 * Math.pow(2, Math.max(0, repeatCount || 0));
  }

  var SUPER_HARD_SPACING = 2;

  /* Insert entry back into queue so exactly `spacing` other cards come
     before it (or at the end if fewer remain). queue[index] is the card
     just graded. Returns a new array. */
  function requeueAfter(queue, index, entry, spacing) {
    var out = queue.slice();
    var at = Math.min(out.length, index + 1 + Math.max(0, spacing));
    out.splice(at, 0, entry);
    return out;
  }

  function recordTime(card) {
    if (!card || typeof card !== 'object') return -1;
    return Math.max(card.updatedAt || 0, card.last || 0);
  }

  function validCard(card) {
    return !!card && typeof card === 'object' &&
      ['ease','interval','reps','lapses','due','last'].every(function (k) {
        return card[k] == null || (typeof card[k] === 'number' && isFinite(card[k]));
      });
  }

  /* Merge an imported state into local state, word by word: whichever
     record was reviewed later wins (ties: more reps wins). Returns
     {state, added, updated, kept, skipped}. */
  function mergeStates(local, imported) {
    var out = {};
    Object.keys(local || {}).forEach(function (k) { out[k] = local[k]; });
    var added = 0, updated = 0, kept = 0, skipped = 0;
    Object.keys(imported || {}).forEach(function (key) {
      var incoming = imported[key];
      if (!validCard(incoming)) { skipped++; return; }
      var existing = out[key];
      if (!existing) { out[key] = incoming; added++; return; }
      var tIn = recordTime(incoming), tLocal = recordTime(existing);
      if (tIn > tLocal || (tIn === tLocal && (incoming.reps || 0) > (existing.reps || 0))) {
        out[key] = incoming; updated++;
      } else kept++;
    });
    return { state: out, added: added, updated: updated, kept: kept, skipped: skipped };
  }

  function intervalLabel(days) {
    if (days <= 1) return '1 day';
    if (days < 30) return days + ' days';
    if (days < 365) return Math.round(days / 30 * 10) / 10 + ' months';
    return Math.round(days / 365 * 10) / 10 + ' years';
  }

  function shuffled(items, random) {
    var out = items.slice();
    var rand = random || Math.random;
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function normalize(word) {
    return String(word).toLocaleLowerCase('de')
      .replace(/^(der|die|das|sich)\s+/, '')
      .replace(/ß/g, 'ss').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u')
      .replace(/[^a-z]/g, '');
  }

  /* Words that look alike (shared prefix, or one edit apart) are easy to
     confuse when they appear back to back, so the queue keeps them apart. */
  function confusable(a, b) {
    var x = normalize(a.german), y = normalize(b.german);
    if (!x || !y || x === y) return x === y;
    var prefix = 0;
    while (prefix < Math.min(x.length, y.length) && x[prefix] === y[prefix]) prefix++;
    if (prefix >= 4) return true;
    if (Math.abs(x.length - y.length) <= 1 && x.length >= 4) {
      var diff = 0;
      for (var i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) diff++;
      if (diff <= 1) return true;
    }
    return false;
  }

  function primaryTopic(entry) {
    return (entry.topics && entry.topics[0]) || 'Other & unassigned';
  }

  /* Greedy interleave: repeatedly take the next card that is not from the
     same topic as the previous card and not confusable with it. Due cards
     keep priority by being passed in first; within the pool the order is
     shuffled first so sessions do not repeat the same sequence. */
  function interleave(cards, random, isPriority) {
    var pool = shuffled(cards, random);
    var out = [];
    while (pool.length) {
      var prev = out[out.length - 1];
      var fits = function (card) {
        return !prev || (primaryTopic(card) !== primaryTopic(prev) && !confusable(card, prev));
      };
      var index = -1;
      if (isPriority) index = pool.findIndex(function (card) { return isPriority(card) && fits(card); });
      if (index === -1) index = pool.findIndex(fits);
      if (index === -1 && prev) {
        index = pool.findIndex(function (card) { return !confusable(card, prev); });
      }
      if (index === -1) index = 0;
      out.push(pool.splice(index, 1)[0]);
    }
    return out;
  }

  /* Build a session queue from entries in the selected topics.
     Due cards come first (most overdue first, then interleaved), new
     cards fill the remaining places. `size` caps the session length. */
  function buildQueue(entries, state, options) {
    var opts = options || {};
    var today = dayStart(opts.now);
    var size = opts.size === 'all' ? Infinity : (opts.size || 20);
    var due = [], fresh = [], later = [];
    entries.forEach(function (entry) {
      var card = state[keyFor(entry)];
      if (!card || !card.last) fresh.push(entry);
      else if (card.due <= today) due.push(entry);
      else later.push(entry);
    });
    if (opts.includeAll || opts.size === 'all') fresh = fresh.concat(later);
    due.sort(function (a, b) {
      return (state[keyFor(a)].due - state[keyFor(b)].due);
    });
    var dueKeys = {};
    due.forEach(function (entry) { dueKeys[keyFor(entry)] = true; });
    var freshPicked = shuffled(fresh, opts.random).slice(0, Math.max(0, size - due.length));
    /* Due cards are picked first whenever the anti-clustering rules allow,
       so a run of due cards from one topic is broken up with new words
       from other topics instead of appearing back to back. */
    var queue = interleave(due.concat(freshPicked), opts.random, function (entry) {
      return !!dueKeys[keyFor(entry)];
    });
    return size === Infinity ? queue : queue.slice(0, size);
  }

  function stats(entries, state, now) {
    var today = dayStart(now);
    var due = 0, learned = 0, fresh = 0;
    entries.forEach(function (entry) {
      var card = state[keyFor(entry)];
      if (!card || !card.last) fresh++;
      else {
        learned++;
        if (card.due <= today) due++;
      }
    });
    return { total: entries.length, due: due, learned: learned, fresh: fresh };
  }

  var api = {
    DAY: DAY, dayStart: dayStart, keyFor: keyFor, newCard: newCard,
    grade: grade, intervalLabel: intervalLabel, shuffled: shuffled,
    confusable: confusable, interleave: interleave, buildQueue: buildQueue,
    stats: stats, primaryTopic: primaryTopic, scheduleDays: scheduleDays,
    scheduleRepeat: scheduleRepeat, repeatSpacing: repeatSpacing,
    SUPER_HARD_SPACING: SUPER_HARD_SPACING, requeueAfter: requeueAfter,
    mergeStates: mergeStates, validCard: validCard
  };
  global.DD_SRS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
