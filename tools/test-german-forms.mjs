/* Tests for docs/german-forms.js and docs/srs-core.js.
   Run: node tools/test-german-forms.mjs */
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const forms = require('../docs/german-forms.js');
const srs = require('../docs/srs-core.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log('ok -', name);
}

function verb(infinitive, present, perfekt) {
  const result = forms.conjugateVerb(infinitive);
  assert.deepEqual(result.present, present, infinitive + ' present');
  assert.equal(result.perfekt, perfekt, infinitive + ' perfekt');
}

check('regular verbs', () => {
  verb('machen', ['mache', 'machst', 'macht', 'machen', 'macht', 'machen'], 'hat gemacht');
  verb('lernen', ['lerne', 'lernst', 'lernt', 'lernen', 'lernt', 'lernen'], 'hat gelernt');
  verb('wohnen', ['wohne', 'wohnst', 'wohnt', 'wohnen', 'wohnt', 'wohnen'], 'hat gewohnt');
});

check('e-insertion and sibilant stems', () => {
  verb('arbeiten', ['arbeite', 'arbeitest', 'arbeitet', 'arbeiten', 'arbeitet', 'arbeiten'], 'hat gearbeitet');
  verb('öffnen', ['öffne', 'öffnest', 'öffnet', 'öffnen', 'öffnet', 'öffnen'], 'hat geöffnet');
  verb('antworten', ['antworte', 'antwortest', 'antwortet', 'antworten', 'antwortet', 'antworten'], 'hat geantwortet');
  verb('heißen', ['heiße', 'heißt', 'heißt', 'heißen', 'heißt', 'heißen'], 'hat geheißen');
  verb('tanzen', ['tanze', 'tanzt', 'tanzt', 'tanzen', 'tanzt', 'tanzen'], 'hat getanzt');
  verb('kosten', ['koste', 'kostest', 'kostet', 'kosten', 'kostet', 'kosten'], 'hat gekostet');
});

check('sein, haben, werden, modals, wissen, möchten', () => {
  verb('sein', ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'], 'ist gewesen');
  verb('haben', ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'], 'hat gehabt');
  verb('werden', ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'], 'ist geworden');
  verb('können', ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'], 'hat gekonnt');
  verb('müssen', ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'], 'hat gemusst');
  verb('wollen', ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'], 'hat gewollt');
  verb('dürfen', ['darf', 'darfst', 'darf', 'dürfen', 'dürft', 'dürfen'], 'hat gedurft');
  verb('sollen', ['soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'], 'hat gesollt');
  verb('mögen', ['mag', 'magst', 'mag', 'mögen', 'mögt', 'mögen'], 'hat gemocht');
  verb('wissen', ['weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen'], 'hat gewusst');
  const moechten = forms.conjugateVerb('möchten');
  assert.deepEqual(moechten.present, ['möchte', 'möchtest', 'möchte', 'möchten', 'möchtet', 'möchten']);
  assert.equal(moechten.perfekt, '—');
  assert.match(moechten.note, /wollte/);
});

check('stem-changing and strong verbs', () => {
  verb('geben', ['gebe', 'gibst', 'gibt', 'geben', 'gebt', 'geben'], 'hat gegeben');
  verb('nehmen', ['nehme', 'nimmst', 'nimmt', 'nehmen', 'nehmt', 'nehmen'], 'hat genommen');
  verb('sehen', ['sehe', 'siehst', 'sieht', 'sehen', 'seht', 'sehen'], 'hat gesehen');
  verb('lesen', ['lese', 'liest', 'liest', 'lesen', 'lest', 'lesen'], 'hat gelesen');
  verb('essen', ['esse', 'isst', 'isst', 'essen', 'esst', 'essen'], 'hat gegessen');
  verb('sprechen', ['spreche', 'sprichst', 'spricht', 'sprechen', 'sprecht', 'sprechen'], 'hat gesprochen');
  verb('helfen', ['helfe', 'hilfst', 'hilft', 'helfen', 'helft', 'helfen'], 'hat geholfen');
  verb('schlafen', ['schlafe', 'schläfst', 'schläft', 'schlafen', 'schlaft', 'schlafen'], 'hat geschlafen');
  verb('fahren', ['fahre', 'fährst', 'fährt', 'fahren', 'fahrt', 'fahren'], 'ist gefahren');
  verb('laufen', ['laufe', 'läufst', 'läuft', 'laufen', 'lauft', 'laufen'], 'ist gelaufen');
  verb('vergessen', ['vergesse', 'vergisst', 'vergisst', 'vergessen', 'vergesst', 'vergessen'], 'hat vergessen');
  verb('empfehlen', ['empfehle', 'empfiehlst', 'empfiehlt', 'empfehlen', 'empfehlt', 'empfehlen'], 'hat empfohlen');
  verb('sterben', ['sterbe', 'stirbst', 'stirbt', 'sterben', 'sterbt', 'sterben'], 'ist gestorben');
  verb('backen', ['backe', 'bäckst', 'bäckt', 'backen', 'backt', 'backen'], 'hat gebacken');
  verb('gehen', ['gehe', 'gehst', 'geht', 'gehen', 'geht', 'gehen'], 'ist gegangen');
  verb('kommen', ['komme', 'kommst', 'kommt', 'kommen', 'kommt', 'kommen'], 'ist gekommen');
  verb('bleiben', ['bleibe', 'bleibst', 'bleibt', 'bleiben', 'bleibt', 'bleiben'], 'ist geblieben');
  verb('denken', ['denke', 'denkst', 'denkt', 'denken', 'denkt', 'denken'], 'hat gedacht');
  verb('bringen', ['bringe', 'bringst', 'bringt', 'bringen', 'bringt', 'bringen'], 'hat gebracht');
  verb('verstehen', ['verstehe', 'verstehst', 'versteht', 'verstehen', 'versteht', 'verstehen'], 'hat verstanden');
});

check('inseparable prefixes and -ieren take no ge-', () => {
  verb('besuchen', ['besuche', 'besuchst', 'besucht', 'besuchen', 'besucht', 'besuchen'], 'hat besucht');
  verb('erklären', ['erkläre', 'erklärst', 'erklärt', 'erklären', 'erklärt', 'erklären'], 'hat erklärt');
  verb('verkaufen', ['verkaufe', 'verkaufst', 'verkauft', 'verkaufen', 'verkauft', 'verkaufen'], 'hat verkauft');
  verb('studieren', ['studiere', 'studierst', 'studiert', 'studieren', 'studiert', 'studieren'], 'hat studiert');
  verb('passieren', ['passiere', 'passierst', 'passiert', 'passieren', 'passiert', 'passieren'], 'ist passiert');
  verb('unterschreiben', ['unterschreibe', 'unterschreibst', 'unterschreibt', 'unterschreiben', 'unterschreibt', 'unterschreiben'], 'hat unterschrieben');
});

check('separable verbs', () => {
  verb('aufstehen', ['stehe auf', 'stehst auf', 'steht auf', 'stehen auf', 'steht auf', 'stehen auf'], 'ist aufgestanden');
  verb('fernsehen', ['sehe fern', 'siehst fern', 'sieht fern', 'sehen fern', 'seht fern', 'sehen fern'], 'hat ferngesehen');
  verb('anfangen', ['fange an', 'fängst an', 'fängt an', 'fangen an', 'fangt an', 'fangen an'], 'hat angefangen');
  verb('einladen', ['lade ein', 'lädst ein', 'lädt ein', 'laden ein', 'ladet ein', 'laden ein'], 'hat eingeladen');
  verb('anziehen', ['ziehe an', 'ziehst an', 'zieht an', 'ziehen an', 'zieht an', 'ziehen an'], 'hat angezogen');
  verb('ausziehen', ['ziehe aus', 'ziehst aus', 'zieht aus', 'ziehen aus', 'zieht aus', 'ziehen aus'], 'ist ausgezogen');
  verb('ankommen', ['komme an', 'kommst an', 'kommt an', 'kommen an', 'kommt an', 'kommen an'], 'ist angekommen');
  verb('einkaufen', ['kaufe ein', 'kaufst ein', 'kauft ein', 'kaufen ein', 'kauft ein', 'kaufen ein'], 'hat eingekauft');
  verb('wehtun', ['tue weh', 'tust weh', 'tut weh', 'tun weh', 'tut weh', 'tun weh'], 'hat wehgetan');
  verb('zuhören', ['höre zu', 'hörst zu', 'hört zu', 'hören zu', 'hört zu', 'hören zu'], 'hat zugehört');
  verb('abholen', ['hole ab', 'holst ab', 'holt ab', 'holen ab', 'holt ab', 'holen ab'], 'hat abgeholt');
  // No ellipsis dots anywhere in separable display forms.
  for (const v of ['aufstehen', 'abholen', 'ankommen', 'fernsehen']) {
    assert.ok(forms.conjugateVerb(v).present.every(f => !f.includes('…')), v + ' has no dots');
  }
});

check('reflexive verbs', () => {
  verb('sich treffen', ['treffe mich', 'triffst dich', 'trifft sich', 'treffen uns', 'trefft euch', 'treffen sich'], 'hat sich getroffen');
  verb('sich waschen', ['wasche mich', 'wäschst dich', 'wäscht sich', 'waschen uns', 'wascht euch', 'waschen sich'], 'hat sich gewaschen');
});

function adjective(base, comparative, superlative) {
  const result = forms.adjectiveForms(base);
  assert.equal(result.comparative, comparative, base + ' comparative');
  assert.equal(result.superlative, superlative, base + ' superlative');
}

check('adjective comparison', () => {
  adjective('klein', 'kleiner', 'am kleinsten');
  adjective('schnell', 'schneller', 'am schnellsten');
  adjective('interessant', 'interessanter', 'am interessantesten');
  adjective('heiß', 'heißer', 'am heißesten');
  adjective('sympathisch', 'sympathischer', 'am sympathischsten');
  adjective('frisch', 'frischer', 'am frischesten');
  adjective('gut', 'besser', 'am besten');
  adjective('viel', 'mehr', 'am meisten');
  adjective('wenig', 'weniger', 'am wenigsten');
  adjective('gern', 'lieber', 'am liebsten');
  adjective('hoch', 'höher', 'am höchsten');
  adjective('groß', 'größer', 'am größten');
  adjective('alt', 'älter', 'am ältesten');
  adjective('warm', 'wärmer', 'am wärmsten');
  adjective('kalt', 'kälter', 'am kältesten');
  adjective('lang', 'länger', 'am längsten');
  adjective('kurz', 'kürzer', 'am kürzesten');
  adjective('jung', 'jünger', 'am jüngsten');
  adjective('stark', 'stärker', 'am stärksten');
  adjective('dunkel', 'dunkler', 'am dunkelsten');
  adjective('teuer', 'teurer', 'am teuersten');
  adjective('gesund', 'gesünder', 'am gesündesten');
  adjective('rosa', '—', '—');
  adjective('kaputt', '—', '—');
});

/* ---- SRS ---- */

check('SM-2 grading intervals', () => {
  const now = new Date('2026-12-30T10:00:00').getTime();
  let card = srs.newCard();
  card = srs.grade(card, 2, now);            // Good, new
  assert.equal(card.interval, 1);
  card = srs.grade(card, 2, now + srs.DAY);  // Good again
  assert.equal(card.interval, 3);
  card = srs.grade(card, 2, now + 4 * srs.DAY);
  assert.equal(card.interval, 8);            // round(3 * 2.5)
  const easy = srs.grade(srs.newCard(), 3, now);
  assert.equal(easy.interval, 4);
  const again = srs.grade(card, 0, now);
  assert.equal(again.interval, 1);
  assert.equal(again.reps, 0);
  assert.equal(again.lapses, 1);
  assert.ok(again.ease < card.ease);
  const hard = srs.grade(card, 1, now);
  assert.equal(hard.interval, Math.round(card.interval * 1.2));
});

check('queue puts due first and interleaves topics', () => {
  const now = new Date('2026-12-30T10:00:00').getTime();
  const entries = [];
  for (const topic of ['Food & drink', 'Home & household', 'Travel & transport']) {
    for (let i = 0; i < 8; i++) {
      entries.push({ german: topic.slice(0, 4) + 'wort' + i, english: 'word ' + topic + i, topics: [topic] });
    }
  }
  const state = {};
  // Make the first 6 entries due yesterday.
  entries.slice(0, 6).forEach(entry => {
    state[srs.keyFor(entry)] = { ease: 2.5, interval: 1, reps: 1, lapses: 0, due: srs.dayStart(now) - srs.DAY, last: srs.dayStart(now) - 2 * srs.DAY };
  });
  let seed = 42;
  const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const queue = srs.buildQueue(entries, state, { size: 12, now, random });
  assert.equal(queue.length, 12);
  const dueKeys = new Set(entries.slice(0, 6).map(e => srs.keyFor(e)));
  assert.ok([...dueKeys].every(key => queue.some(e => srs.keyFor(e) === key)), 'all due cards included');
  assert.ok(queue.slice(0, 8).filter(e => dueKeys.has(srs.keyFor(e))).length >= 4, 'due cards prioritised early');
  for (let i = 1; i < queue.length; i++) {
    assert.notEqual(srs.primaryTopic(queue[i]), srs.primaryTopic(queue[i - 1]),
      'no same topic back to back at ' + i);
  }
});

check('confusable words are kept apart', () => {
  assert.ok(srs.confusable({ german: 'der Hund' }, { german: 'die Hand' }));
  assert.ok(srs.confusable({ german: 'schon' }, { german: 'schön' }));
  assert.ok(!srs.confusable({ german: 'der Tisch' }, { german: 'laufen' }));
});


check('day-button scheduling 1-8 days + repeat due tomorrow', () => {
  const now = new Date('2026-12-30T10:00:00').getTime();
  for (const n of [1, 2, 3, 8]) {
    const card = srs.scheduleDays(srs.newCard(), n, now);
    assert.equal(card.interval, n);
    assert.equal(card.due, srs.dayStart(now) + n * srs.DAY);
    assert.equal(card.updatedAt, now);
  }
  const rep = srs.scheduleRepeat(srs.newCard(), now);
  assert.equal(rep.due, srs.dayStart(now) + srs.DAY);
  assert.equal(rep.lapses, 1);
  // backward compat: old record without updatedAt still schedules/stats
  const old = { ease: 2.5, interval: 3, reps: 2, lapses: 0, due: srs.dayStart(now), last: srs.dayStart(now) - srs.DAY };
  assert.equal(srs.scheduleDays(old, 5, now).reps, 3);
});

check('repeat requeue spacing 4 -> 8 -> 16, super hard always 2', () => {
  assert.equal(srs.repeatSpacing(0), 4);
  assert.equal(srs.repeatSpacing(1), 8);
  assert.equal(srs.repeatSpacing(2), 16);
  assert.equal(srs.SUPER_HARD_SPACING, 2);
  const mk = n => Array.from({ length: n }, (_, i) => 'c' + i);
  // current card at index 0; exactly `spacing` other cards before it returns
  let q = srs.requeueAfter(mk(20), 0, 'X', srs.repeatSpacing(0));
  assert.equal(q.indexOf('X'), 5); // c1..c4 then X
  q = srs.requeueAfter(mk(30), 0, 'X', srs.repeatSpacing(1));
  assert.equal(q.indexOf('X'), 9);
  q = srs.requeueAfter(mk(40), 0, 'X', srs.repeatSpacing(2));
  assert.equal(q.indexOf('X'), 17);
  q = srs.requeueAfter(mk(10), 0, 'X', srs.SUPER_HARD_SPACING);
  assert.equal(q.indexOf('X'), 3); // 2 other cards, then repeat
  // fewer cards remain than spacing: goes to the end
  q = srs.requeueAfter(mk(3), 0, 'X', 16);
  assert.equal(q[q.length - 1], 'X');
});

check('session size 1000 and all-selected queue', () => {
  const now = new Date('2026-12-30T10:00:00').getTime();
  const entries = Array.from({ length: 900 }, (_, i) => ({
    german: 'wort' + i, english: 'word' + i, topics: ['T' + (i % 5)]
  }));
  let seed = 7;
  const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  assert.equal(srs.buildQueue(entries, {}, { size: 1000, now, random }).length, 900);
  // not-due learned words excluded normally, included with size 'all'
  const state = {};
  entries.slice(0, 100).forEach(e => {
    state[srs.keyFor(e)] = { ease: 2.5, interval: 8, reps: 3, lapses: 0,
      due: srs.dayStart(now) + 5 * srs.DAY, last: srs.dayStart(now), updatedAt: now };
  });
  assert.equal(srs.buildQueue(entries, state, { size: 1000, now, random }).length, 800);
  assert.equal(srs.buildQueue(entries, state, { size: 'all', now, random }).length, 900);
});

check('import merge: later review wins per word', () => {
  const now = new Date('2026-12-30T10:00:00').getTime();
  const local = {
    'a|a': { ease: 2.5, interval: 1, reps: 1, lapses: 0, due: now, last: now - srs.DAY, updatedAt: now - srs.DAY },
    'b|b': { ease: 2.5, interval: 8, reps: 5, lapses: 0, due: now + 8 * srs.DAY, last: now, updatedAt: now }
  };
  const imported = {
    'a|a': { ease: 2.5, interval: 3, reps: 2, lapses: 0, due: now + 3 * srs.DAY, last: now, updatedAt: now },
    'b|b': { ease: 2.5, interval: 1, reps: 1, lapses: 1, due: now, last: now - 2 * srs.DAY, updatedAt: now - 2 * srs.DAY },
    'c|c': { ease: 2.5, interval: 2, reps: 1, lapses: 0, due: now + 2 * srs.DAY, last: now, updatedAt: now },
    'bad|bad': 'nope'
  };
  const result = srs.mergeStates(local, imported);
  assert.equal(result.state['a|a'].interval, 3); // imported later -> updated
  assert.equal(result.state['b|b'].interval, 8); // local later -> kept
  assert.ok(result.state['c|c']);                // new -> added
  assert.deepEqual([result.added, result.updated, result.kept, result.skipped], [1, 1, 1, 1]);
});

check('verb column order ich/du/Sie/er/sie/es/wir/ihr/Sie/sie', () => {
  // Same mapping as VERB_COLUMNS in docs/forms.js
  const order = [0, 1, 5, 2, 2, 2, 3, 4, 5, 5];
  const sein = forms.conjugateVerb('sein').present;
  assert.deepEqual(order.map(i => sein[i]),
    ['bin', 'bist', 'sind', 'ist', 'ist', 'ist', 'sind', 'seid', 'sind', 'sind']);
  const besuchen = forms.conjugateVerb('besuchen').present;
  assert.deepEqual(order.map(i => besuchen[i]),
    ['besuche', 'besuchst', 'besuchen', 'besucht', 'besucht', 'besucht',
     'besuchen', 'besucht', 'besuchen', 'besuchen']);
});

check('irregular classification: conjugation, not separability', () => {
  // Irregular: modals, sein/haben, stem change, strong Partizip,
  // and separable compounds of irregular bases.
  for (const v of ['sein', 'haben', 'können', 'wissen', 'geben', 'fahren',
                   'ankommen', 'abfahren', 'fernsehen', 'aufstehen',
                   'sich treffen', 'sich waschen', 'wehtun', 'unterschreiben']) {
    assert.equal(forms.isIrregularVerb(v), true, v + ' irregular');
    assert.equal(forms.conjugateVerb(v).irregular, true, v + ' flag');
  }
  // Regular: plain, -ieren, inseparable, sein-auxiliary-only, and
  // separable-but-regular compounds.
  for (const v of ['machen', 'arbeiten', 'studieren', 'besuchen',
                   'passieren', 'reisen', 'abholen', 'aufmachen',
                   'einkaufen', 'anklicken', 'aufräumen', 'zuhören']) {
    assert.equal(forms.isIrregularVerb(v), false, v + ' regular');
    assert.equal(forms.conjugateVerb(v).irregular, false, v + ' flag');
  }
  for (const a of ['gut', 'viel', 'gern', 'hoch', 'alt', 'warm', 'dunkel',
                   'teuer', 'müde', 'neu', 'frisch', 'früh', 'rosa', 'kaputt']) {
    assert.equal(forms.isIrregularAdjective(a), true, a + ' irregular');
    assert.equal(forms.adjectiveForms(a).irregular, true, a + ' flag');
  }
  // Overrides that spell out the regular result stay regular.
  for (const a of ['klein', 'schnell', 'interessant', 'frei', 'nass', 'offen', 'lieb', 'wenig']) {
    assert.equal(forms.isIrregularAdjective(a), false, a + ' regular');
    assert.equal(forms.adjectiveForms(a).irregular, false, a + ' flag');
  }
});

check('groupByRegularity: irregular first, alphabetical within group', () => {
  const travel = ['abfahren', 'abholen', 'ankommen', 'aussteigen', 'einsteigen',
                  'fahren', 'fliegen', 'gehen', 'kommen', 'laufen', 'parken', 'reisen']
    .map(german => ({ german, english: german }));
  const groups = forms.groupByRegularity(travel, 'verbs');
  assert.deepEqual(groups.regular.map(e => e.german), ['abholen', 'parken', 'reisen']);
  assert.deepEqual(groups.irregular.map(e => e.german),
    ['abfahren', 'ankommen', 'aussteigen', 'einsteigen', 'fahren', 'fliegen',
     'gehen', 'kommen', 'laufen']);
  const adjs = ['alt', 'billig', 'gut', 'klein', 'rosa', 'schnell']
    .map(german => ({ german, english: german }));
  const adjGroups = forms.groupByRegularity(adjs, 'adjectives');
  assert.deepEqual(adjGroups.irregular.map(e => e.german), ['alt', 'gut', 'rosa']);
  assert.deepEqual(adjGroups.regular.map(e => e.german), ['billig', 'klein', 'schnell']);
  assert.deepEqual(forms.groupByRegularity([], 'verbs'), { irregular: [], regular: [] });
});

console.log('\nAll ' + passed + ' test groups passed.');
