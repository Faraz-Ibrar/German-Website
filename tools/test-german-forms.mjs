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
  verb('aufstehen', ['stehe … auf', 'stehst … auf', 'steht … auf', 'stehen … auf', 'steht … auf', 'stehen … auf'], 'ist aufgestanden');
  verb('fernsehen', ['sehe … fern', 'siehst … fern', 'sieht … fern', 'sehen … fern', 'seht … fern', 'sehen … fern'], 'hat ferngesehen');
  verb('anfangen', ['fange … an', 'fängst … an', 'fängt … an', 'fangen … an', 'fangt … an', 'fangen … an'], 'hat angefangen');
  verb('einladen', ['lade … ein', 'lädst … ein', 'lädt … ein', 'laden … ein', 'ladet … ein', 'laden … ein'], 'hat eingeladen');
  verb('anziehen', ['ziehe … an', 'ziehst … an', 'zieht … an', 'ziehen … an', 'zieht … an', 'ziehen … an'], 'hat angezogen');
  verb('ausziehen', ['ziehe … aus', 'ziehst … aus', 'zieht … aus', 'ziehen … aus', 'zieht … aus', 'ziehen … aus'], 'ist ausgezogen');
  verb('ankommen', ['komme … an', 'kommst … an', 'kommt … an', 'kommen … an', 'kommt … an', 'kommen … an'], 'ist angekommen');
  verb('einkaufen', ['kaufe … ein', 'kaufst … ein', 'kauft … ein', 'kaufen … ein', 'kauft … ein', 'kaufen … ein'], 'hat eingekauft');
  verb('wehtun', ['tue … weh', 'tust … weh', 'tut … weh', 'tun … weh', 'tut … weh', 'tun … weh'], 'hat wehgetan');
  verb('zuhören', ['höre … zu', 'hörst … zu', 'hört … zu', 'hören … zu', 'hört … zu', 'hören … zu'], 'hat zugehört');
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

console.log('\nAll ' + passed + ' test groups passed.');
