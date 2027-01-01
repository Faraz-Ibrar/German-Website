/* Tests for the difficult-words list, repeat options, Perfekt audio
 * markup and the FSRS-4.5 backend.
 * Run: node tools/test-difficult.mjs */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const srs = require('../docs/srs-core.js');
const difficult = require('../docs/difficult-core.js');
const sync = require('../docs/sync-core.js');
const read = name => readFileSync(new URL('../docs/' + name, import.meta.url), 'utf8');

let passed = 0;
function check(name, fn) { fn(); passed += 1; console.log('ok -', name); }

const T0 = new Date(2027, 0, 1, 12, 0, 0).getTime();
const hund = { german: 'der Hund', english: 'dog', category: 'Nouns', topics: ['Animals'] };
const katze = { german: 'die Katze', english: 'cat', category: 'Nouns', topics: ['Animals'] };
const brot = { german: 'das Brot', english: 'bread', category: 'Nouns', topics: ['Food'] };
const gehen = { german: 'gehen', english: 'go', category: 'Verbs', topics: ['Everyday actions'] };

check('difficult add/remove/toggle with tombstones; progress untouched', () => {
  let map = {};
  map = difficult.setDifficult(map, difficult.keyFor(hund), true, T0);
  assert.equal(difficult.count(map), 1);
  assert.ok(difficult.isActive(map[difficult.keyFor(hund)]));
  map = difficult.toggle(map, difficult.keyFor(hund), T0 + 1000);
  assert.equal(difficult.count(map), 0, 'removed');
  assert.ok(map[difficult.keyFor(hund)].removedAt > T0, 'tombstone kept for sync');
  map = difficult.toggle(map, difficult.keyFor(hund), T0 + 2000);
  assert.equal(difficult.count(map), 1, 're-added after removal');
  /* key matches SRS identity */
  assert.equal(difficult.keyFor(hund), srs.keyFor(hund));
});

check('sync merge: tombstone beats older add, fresh re-add beats tombstone', () => {
  const key = difficult.keyFor(katze);
  const phone = { [key]: { addedAt: T0, removedAt: T0 + 5000 } };   // removed later
  const laptop = { [key]: { addedAt: T0, removedAt: 0 } };           // stale add
  let merged = difficult.mergeDifficult(laptop, phone).map;
  assert.equal(difficult.count(merged), 0, 'removal not resurrected');
  merged = difficult.mergeDifficult(phone, laptop).map;
  assert.equal(difficult.count(merged), 0, 'same result either direction');
  const readded = { [key]: { addedAt: T0 + 9000, removedAt: T0 + 5000 } };
  merged = difficult.mergeDifficult(phone, readded).map;
  assert.equal(difficult.count(merged), 1, 'fresh re-add wins');
  const result = difficult.mergeDifficult({}, { bad: 'nope', [key]: { addedAt: T0 } });
  assert.equal(result.skipped, 1);
  assert.equal(result.added, 1);
});

check('clear all tombstones everything', () => {
  let map = {};
  for (const e of [hund, katze, brot]) map = difficult.setDifficult(map, difficult.keyFor(e), true, T0);
  map = difficult.clearAll(map, T0 + 1000);
  assert.equal(difficult.count(map), 0);
  assert.equal(Object.keys(map).length, 3, 'tombstones retained');
});

check('payload validation: difficult optional, damaged rejected (old payloads ok)', () => {
  const base = { app: 'deutsch-daily-srs', version: 1, state: {}, selection: { topics: [] } };
  assert.equal(sync.progressPayloadProblem(base), null, 'old payload without difficult');
  assert.equal(sync.progressPayloadProblem({ ...base, difficult: { 'a|b': { addedAt: 1, removedAt: 0 } } }), null);
  assert.ok(sync.progressPayloadProblem({ ...base, difficult: [] }));
  assert.ok(sync.progressPayloadProblem({ ...base, difficult: { 'a|b': { addedAt: 'x' } } }));
  const worker = readFileSync(new URL('../sync-worker/worker.js', import.meta.url), 'utf8');
  assert.ok(worker.includes('payload.difficult'), 'worker validates difficult too');
});

check('FSRS-4.5 known values: S0, D0, R(S)=0.9, interval(0.9)=S', () => {
  assert.equal(srs.fsrsInitialStability(3), 3.7145, 'new card Good stability = w[2]');
  assert.equal(srs.fsrsInitialStability(1), 0.4872);
  assert.equal(srs.fsrsInitialStability(4), 13.8206);
  assert.ok(Math.abs(srs.fsrsInitialDifficulty(3) - 5.1618) < 1e-9, 'D0(3)=w4');
  assert.ok(Math.abs(srs.fsrsInitialDifficulty(1) - 7.6214) < 1e-9);
  assert.ok(Math.abs(srs.fsrsRetrievabilityAt(3.7145, 3.7145) - 0.9) < 1e-9);
  assert.ok(Math.abs(srs.fsrsInterval(3.7145) - 3.7145) < 1e-9);
  assert.equal(srs.DESIRED_RETENTION, 0.9);
  assert.equal(srs.FSRS_W.length, 17);
});

check('FSRS grade mapping + state updates under day buttons', () => {
  assert.equal(srs.fsrsGradeForDays(1), 2);
  assert.equal(srs.fsrsGradeForDays(2), 2);
  assert.equal(srs.fsrsGradeForDays(4), 3);
  assert.equal(srs.fsrsGradeForDays(8), 3);
  assert.equal(srs.fsrsGradeForDays(16), 4);
  assert.equal(srs.fsrsGradeForDays(30), 4);
  let card = srs.scheduleDays(srs.newCard(), 4, T0);
  assert.equal(card.fsrs.stability, 3.7145);
  assert.equal(card.due, srs.dayStart(T0) + 4 * srs.DAY, 'explicit day choice still sets due');
  const r = srs.fsrsRetrievability(card, T0 + 3.7145 * srs.DAY);
  assert.ok(Math.abs(r - 0.9) < 0.01, 'recall decays to 90% at stability, got ' + r);
  const recalled = srs.scheduleDays(card, 8, T0 + 4 * srs.DAY);
  assert.ok(recalled.fsrs.stability > card.fsrs.stability, 'recall grows stability');
  const forgotten = srs.scheduleRepeat(card, T0 + 4 * srs.DAY);
  assert.ok(forgotten.fsrs.stability < card.fsrs.stability, 'Again shrinks stability');
  assert.ok(forgotten.fsrs.difficulty > card.fsrs.difficulty, 'Again raises difficulty');
  /* Legacy record without fsrs gains it, seeded from interval */
  const legacy = { ease: 2.5, interval: 6, reps: 3, lapses: 0, due: T0, last: T0 - 6 * srs.DAY, updatedAt: T0 };
  const upgraded = srs.scheduleDays(legacy, 8, T0);
  assert.equal(upgraded.fsrs.stability, 6, 'seeded from existing interval');
  assert.equal(upgraded.reps, 4, 'no progress lost');
  assert.ok(srs.validCard(upgraded));
});

check('repeat fixed 4/8/12 requeue exactly; gradual doubles 4/8/16', () => {
  const queue = Array.from({ length: 20 }, (_, i) => ({ german: 'w' + i, english: 'e' + i, topics: ['T'] }));
  for (const n of [4, 8, 12]) {
    const out = srs.requeueAfter(queue, 0, queue[0], n);
    assert.equal(out[n + 1], queue[0], `repeat ${n}: exactly ${n} cards before it returns`);
    assert.equal(out.length, 21);
  }
  const short = srs.requeueAfter(queue.slice(0, 3), 0, queue[0], 12);
  assert.equal(short[short.length - 1], queue[0], 'capped at end of short queue');
  assert.deepEqual([0, 1, 2, 3].map(n => srs.repeatSpacing(n)), [4, 8, 16, 32]);
});

check('difficult queue: only difficult, due + lowest recall first', () => {
  const entries = [hund, katze, brot, gehen];
  let map = {};
  for (const e of [hund, brot, gehen]) map = difficult.setDifficult(map, difficult.keyFor(e), true, T0);
  const active = new Set(difficult.activeKeys(map));
  const pool = entries.filter(e => active.has(srs.keyFor(e)));
  const state = {};
  /* Hund: reviewed long ago, stability tiny -> recall near 0, due.
     Brot: reviewed yesterday with big stability -> recall high, not due.
     Gehen: new. */
  state[srs.keyFor(hund)] = { ...srs.newCard(), last: T0 - 30 * srs.DAY, due: T0 - 20 * srs.DAY,
    fsrs: { stability: 1, difficulty: 8, lastReview: T0 - 30 * srs.DAY, reviews: 5 } };
  state[srs.keyFor(brot)] = { ...srs.newCard(), last: T0 - srs.DAY, due: T0 + 20 * srs.DAY,
    fsrs: { stability: 30, difficulty: 3, lastReview: T0 - srs.DAY, reviews: 5 } };
  const queue = srs.buildDifficultQueue(pool, state, { now: T0 });
  assert.equal(queue.length, 3);
  assert.ok(!queue.includes(katze), 'non-difficult word excluded');
  assert.equal(queue[0], hund, 'most forgotten due word first');
  assert.equal(queue[queue.length - 1], brot, 'not-due high-recall word last');
});

check('Perfekt audio markup: forms desktop/mobile + session line', () => {
  const forms = read('forms.js');
  assert.ok(forms.includes('perfektSoundButton(c.perfekt)'), 'forms Perfekt speaker');
  assert.ok(forms.includes('data-sound="${esc(perfekt)}"'), 'speaks the Perfekt form text');
  assert.ok(forms.includes('Play Perfekt pronunciation'), 'labelled');
  const session = read('session.js');
  assert.ok(session.includes('data-review="perfekt-audio"'), 'session Perfekt listen');
  assert.ok(session.includes('DD_SPEECH.play(perfekt'), 'session speaks Perfekt');
  assert.ok(session.includes('conjugateVerb(entry.german).perfekt'), 'looked up in german-forms');
  const sessionHtml = read('session.html');
  assert.ok(sessionHtml.includes('german-forms.js'), 'session loads german-forms');
});

check('star accessible everywhere + nav badge + difficult page', () => {
  for (const page of ['index.html', 'vocabulary.html', 'review.html', 'forms.html', 'difficult.html']) {
    const html = read(page);
    assert.ok(html.includes('href="./difficult.html"'), page + ' nav link');
    assert.ok(html.includes('data-difficult-badge'), page + ' badge');
    assert.ok(html.includes('difficult-core.js?v=20270101a'), page + ' core loaded');
  }
  assert.ok(read('vocabulary.js').includes('DD_DIFFICULT.starHtml'), 'vocabulary stars');
  assert.ok(read('forms.js').includes('DD_DIFFICULT.starHtml'), 'forms stars');
  assert.ok(read('session.js').includes('DD_DIFFICULT.starHtml'), 'session star');
  const page = read('difficult.html');
  assert.ok(page.includes('session.html?source=difficult'), 'practice link');
  const js = read('difficult.js');
  for (const needle of ['data-remove', 'difficult-clear', 'fsrsRetrievability',
    'Stability', 'Recall now', 'No difficult words yet', 'mergeDifficult']) {
    assert.ok(js.includes(needle), 'difficult.js: ' + needle);
  }
  assert.ok(read('review.js').includes('session.html?source=difficult'), 'review setup practice link');
  assert.ok(read('session.js').includes("get('source') === 'difficult'"), 'session difficult mode');
});

check('sync payloads carry difficult (review, session, difficult, import)', () => {
  for (const file of ['review.js', 'session.js', 'difficult.js']) {
    const js = read(file);
    assert.ok(js.includes('difficult: window.DD_DIFFICULT.load()'), file + ' payload');
    assert.ok(js.includes('mergeDifficult'), file + ' merges on pull');
  }
});

check('difficult page mirrors vocabulary page structure', () => {
  const page = read('difficult.html');
  for (const needle of ['vocab-library', 'vocab-kicker', 'vocab-filters',
    'id="difficult-category"', 'id="difficult-topic"', 'id="difficult-sort"',
    'vocab-toolbar', 'id="difficult-reveal"', 'id="difficult-hide"',
    'Reveal all', 'Hide all', 'styles.css?v=20270101b', 'difficult.js?v=20270101b']) {
    assert.ok(page.includes(needle), 'difficult.html: ' + needle);
  }
  const js = read('difficult.js');
  for (const needle of ["'Days of the week','Months','Seasons','Nouns','Verbs','Adjectives','Small words','Numbers'",
    'vocab-group-head', 'vocab-scroll', 'revision-table difficult-table',
    'revision-disclosure', 'data-eye', '>English</th>', '>German</th>',
    '>Sound</th>', '>Difficult</th>', 'View conjugations',
    'difficult-perfekt-listen', 'populateFilters']) {
    assert.ok(js.includes(needle), 'difficult.js: ' + needle);
  }
  assert.ok(!js.includes('difficult-row'), 'old card rows gone');
  const css = read('styles.css');
  assert.ok(css.includes('.difficult-filters { grid-template-columns: 2fr 1fr 1fr 1fr; }'));
  assert.ok(css.includes('.difficult-library .revision-table { min-width: 520px; }'));
});

console.log(`\n${passed} difficult/FSRS checks passed`);
