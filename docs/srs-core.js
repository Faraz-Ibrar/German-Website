/* Spaced-repetition core: FSRS-4.5 (Anki's algorithm) underneath
 * Faraz's explicit day buttons + interleaved queue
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


  /* ---- FSRS-4.5 (the algorithm Anki uses) ----
     Each card carries fsrs:{stability, difficulty, lastReview,
     reviews} alongside the day-button fields. Stability = days until
     recall probability drops to the desired retention (0.9);
     difficulty 1 (easy) .. 10 (hard); retrievability R is the
     predicted recall chance right now. Faraz's explicit day choice
     still sets the due date; FSRS state updates underneath, orders
     difficult practice (lowest R first) and is shown on the
     difficult page. Default FSRS-4.5 weights w[0..16]:
       S0(G)=w[G-1]; D0(G)=w4-(G-3)*w5
       R(t,S)=(1+(19/81)*t/S)^-0.5 ; interval(0.9)=S
       recall: S'=S*(e^w8*(11-D)*S^-w9*(e^(w10*(1-R))-1)*hp*eb+1)
       forget: S'=w11*D^-w12*((S+1)^w13-1)*e^(w14*(1-R)), capped at S
       D'=w7*D0(3)+(1-w7)*(D-w6*(G-3)) (mean reversion). */
  var FSRS_W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298,
    0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246,
    1.587, 0.2272, 2.8755];
  var FSRS_FACTOR = 19 / 81, FSRS_DECAY = -0.5, DESIRED_RETENTION = 0.9;

  function clampFsrs(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function fsrsInitialStability(grade) { return FSRS_W[grade - 1]; }
  function fsrsInitialDifficulty(grade) {
    return clampFsrs(FSRS_W[4] - (grade - 3) * FSRS_W[5], 1, 10);
  }
  function fsrsRetrievabilityAt(elapsedDays, stability) {
    if (!stability || stability <= 0) return 0;
    return Math.pow(1 + FSRS_FACTOR * Math.max(0, elapsedDays) / stability, FSRS_DECAY);
  }
  function fsrsInterval(stability, retention) {
    var r = retention || DESIRED_RETENTION;
    return stability / FSRS_FACTOR * (Math.pow(r, 1 / FSRS_DECAY) - 1);
  }
  function fsrsNextDifficulty(difficulty, grade) {
    var next = difficulty - FSRS_W[6] * (grade - 3);
    return clampFsrs(FSRS_W[7] * fsrsInitialDifficulty(3) + (1 - FSRS_W[7]) * next, 1, 10);
  }
  function fsrsRecallStability(difficulty, stability, retrievability, grade) {
    var hardPenalty = grade === 2 ? FSRS_W[15] : 1;
    var easyBonus = grade === 4 ? FSRS_W[16] : 1;
    return stability * (Math.exp(FSRS_W[8]) * (11 - difficulty) *
      Math.pow(stability, -FSRS_W[9]) *
      (Math.exp(FSRS_W[10] * (1 - retrievability)) - 1) *
      hardPenalty * easyBonus + 1);
  }
  function fsrsForgetStability(difficulty, stability, retrievability) {
    var next = FSRS_W[11] * Math.pow(difficulty, -FSRS_W[12]) *
      (Math.pow(stability + 1, FSRS_W[13]) - 1) *
      Math.exp(FSRS_W[14] * (1 - retrievability));
    return Math.min(next, stability);
  }

  /* Grade mapping for the day buttons: Repeat/Super hard = Again(1),
     1-2 days = Hard(2), 4-8 days = Good(3), 16-30 days = Easy(4). */
  function fsrsGradeForDays(days) {
    return days <= 2 ? 2 : days <= 8 ? 3 : 4;
  }

  /* Advance a card's FSRS state for a 1..4 grade. Existing records
     without fsrs state gain it on their next grade (seeded from the
     current interval when there is one); nothing is lost. */
  function fsrsUpdate(card, grade, now) {
    var stamp = now == null ? Date.now() : now;
    var prev = card && card.fsrs;
    if (!prev || !(prev.stability > 0)) {
      var seeded = card && card.interval > 0 && card.last;
      return {
        stability: seeded ? Math.max(0.1, card.interval) : fsrsInitialStability(grade),
        difficulty: fsrsInitialDifficulty(grade),
        lastReview: stamp, reviews: 1
      };
    }
    var elapsed = Math.max(0, (stamp - (prev.lastReview || stamp)) / DAY);
    var r = fsrsRetrievabilityAt(elapsed, prev.stability);
    var difficulty = fsrsNextDifficulty(prev.difficulty || fsrsInitialDifficulty(3), grade);
    var stability = grade === 1
      ? fsrsForgetStability(difficulty, prev.stability, r)
      : fsrsRecallStability(difficulty, prev.stability, r, grade);
    return {
      stability: Math.max(0.1, stability), difficulty: difficulty,
      lastReview: stamp, reviews: (prev.reviews || 0) + 1
    };
  }

  /* Predicted recall chance (0..1) for a stored card right now;
     null when the word has never been reviewed. */
  function fsrsRetrievability(card, now) {
    if (!card || !card.fsrs || !(card.fsrs.stability > 0)) return null;
    var stamp = now == null ? Date.now() : now;
    var elapsed = Math.max(0, (stamp - (card.fsrs.lastReview || stamp)) / DAY);
    return fsrsRetrievabilityAt(elapsed, card.fsrs.stability);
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
    next.fsrs = fsrsUpdate(card, quality + 1, now);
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
      updatedAt: now == null ? Date.now() : now,
      fsrs: fsrsUpdate(card, fsrsGradeForDays(n), now)
    };
  }

  function scheduleRepeat(card, now) {
    var today = dayStart(now);
    return {
      ease: card.ease || 2.5, interval: 1, reps: card.reps || 0,
      lapses: (card.lapses || 0) + 1, due: today + DAY, last: today,
      updatedAt: now == null ? Date.now() : now,
      fsrs: fsrsUpdate(card, 1, now)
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
      }) &&
      (card.fsrs == null || (typeof card.fsrs === 'object' && !Array.isArray(card.fsrs) &&
        ['stability','difficulty','lastReview','reviews'].every(function (k) {
          return card.fsrs[k] == null ||
            (typeof card.fsrs[k] === 'number' && isFinite(card.fsrs[k]));
        })));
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


  /* Difficult-words practice queue: only the given entries, due (or
     new) words first, ordered by lowest FSRS retrievability so the
     words closest to being forgotten come first; confusable and
     same-topic neighbours are kept apart where the order allows. */
  function buildDifficultQueue(entries, state, options) {
    var opts = options || {};
    var today = dayStart(opts.now);
    var annotated = entries.map(function (entry) {
      var card = state[keyFor(entry)];
      var r = fsrsRetrievability(card, opts.now);
      return {
        entry: entry,
        /* Bucket 0: due and reviewed (weakest memory first);
           1: new, never reviewed; 2: scheduled for later. */
        bucket: !card || !card.last ? 1 : card.due <= today ? 0 : 2,
        retrievability: r == null ? 0 : r,
        addedAt: (opts.addedAt && opts.addedAt[keyFor(entry)]) || 0
      };
    });
    annotated.sort(function (a, b) {
      if (a.bucket !== b.bucket) return a.bucket - b.bucket;
      if (a.retrievability !== b.retrievability) {
        return a.retrievability - b.retrievability;
      }
      return a.addedAt - b.addedAt;
    });
    var pool = annotated.map(function (item) { return item.entry; });
    var out = [];
    while (pool.length) {
      var prev = out[out.length - 1];
      var index = 0;
      if (prev) {
        index = pool.findIndex(function (card) {
          return primaryTopic(card) !== primaryTopic(prev) && !confusable(card, prev);
        });
        if (index === -1) {
          index = pool.findIndex(function (card) { return !confusable(card, prev); });
        }
        if (index === -1) index = 0;
        /* Do not let anti-clustering bury the most-forgotten words:
           only look a few places ahead for a better neighbour. */
        if (index > 4) index = 0;
      }
      out.push(pool.splice(index, 1)[0]);
    }
    return out;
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
    mergeStates: mergeStates, validCard: validCard,
    FSRS_W: FSRS_W, DESIRED_RETENTION: DESIRED_RETENTION,
    fsrsInitialStability: fsrsInitialStability,
    fsrsInitialDifficulty: fsrsInitialDifficulty,
    fsrsRetrievabilityAt: fsrsRetrievabilityAt,
    fsrsInterval: fsrsInterval, fsrsNextDifficulty: fsrsNextDifficulty,
    fsrsRecallStability: fsrsRecallStability,
    fsrsForgetStability: fsrsForgetStability,
    fsrsGradeForDays: fsrsGradeForDays, fsrsUpdate: fsrsUpdate,
    fsrsRetrievability: fsrsRetrievability,
    buildDifficultQueue: buildDifficultQueue
  };
  global.DD_SRS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
