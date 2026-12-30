/* German verb conjugation + adjective comparison for the A1 vocabulary.
 *
 * Regular verbs are conjugated by rule. Strong/irregular verbs that occur
 * in the site's vocabulary are listed explicitly in IRREGULAR below
 * (present-tense stem change and/or Partizip II). Separable verbs are
 * listed in SEPARABLE; inseparable prefixes (be-, er-, ver-, ...) never
 * take ge- in the Partizip II, and -ieren verbs never take ge- either.
 *
 * Works in the browser (window.DD_FORMS) and in Node for tests
 * (module.exports), with no dependencies.
 */
(function (global) {
  'use strict';

  var PERSONS = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie/Sie'];
  var REFLEXIVE = ['mich', 'dich', 'sich', 'uns', 'euch', 'sich'];

  /* Separable verbs present in the vocabulary: infinitive -> prefix.
     The base verb is conjugated and the prefix goes to the end. */
  var SEPARABLE = {
    abfahren: 'ab', abgeben: 'ab', abholen: 'ab',
    anbieten: 'an', anfangen: 'an', ankommen: 'an', ankreuzen: 'an',
    anklicken: 'an', anrufen: 'an', anziehen: 'an',
    aufhören: 'auf', aufmachen: 'auf', aufräumen: 'auf',
    aufstehen: 'auf', aufwachen: 'auf',
    ausfüllen: 'aus', ausgehen: 'aus', aussehen: 'aus',
    aussteigen: 'aus', ausziehen: 'aus',
    einkaufen: 'ein', einladen: 'ein', einschlafen: 'ein',
    einsteigen: 'ein', einziehen: 'ein',
    fernsehen: 'fern', mitbringen: 'mit', mitkommen: 'mit',
    umsteigen: 'um', umziehen: 'um', vorlesen: 'vor',
    wehtun: 'weh', zuhören: 'zu', zumachen: 'zu', zurückkommen: 'zurück'
  };

  /* Verbs whose Perfekt uses sein (movement / change of state / bleiben).
     Separable compounds inherit this from their base where listed. */
  var SEIN = {};
  ('sein werden bleiben gehen kommen fahren laufen fliegen steigen fallen ' +
   'sterben wachsen passieren begegnen folgen reisen schwimmen springen ' +
   'reiten aufstehen aufwachen einschlafen ankommen abfahren einsteigen ' +
   'aussteigen umsteigen ausgehen ausziehen einziehen umziehen ' +
   'zurückkommen mitkommen spazieren').split(' ')
    .forEach(function (verb) { SEIN[verb] = true; });

  /* Irregular / strong verbs in the vocabulary.
     du/er: present-tense forms when they differ from the regular rule.
     full:  complete present tense [ich, du, er, wir, ihr, sie].
     partizip: Partizip II when it is not ge- + stem + -t.
     aux:   'sein' or 'haben' when it overrides the SEIN list. */
  var IRREGULAR = {
    sein:      { full: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'], partizip: 'gewesen', aux: 'sein' },
    haben:     { full: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'], partizip: 'gehabt' },
    werden:    { full: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'], partizip: 'geworden', aux: 'sein' },
    können:    { full: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'], partizip: 'gekonnt' },
    müssen:    { full: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'], partizip: 'gemusst' },
    wollen:    { full: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'], partizip: 'gewollt' },
    dürfen:    { full: ['darf', 'darfst', 'darf', 'dürfen', 'dürft', 'dürfen'], partizip: 'gedurft' },
    sollen:    { full: ['soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'], partizip: 'gesollt' },
    mögen:     { full: ['mag', 'magst', 'mag', 'mögen', 'mögt', 'mögen'], partizip: 'gemocht' },
    möchten:   { full: ['möchte', 'möchtest', 'möchte', 'möchten', 'möchtet', 'möchten'], partizip: null,
                 note: 'möchten is the polite form of mögen; in the Perfekt use wollte (ich wollte …).' },
    wissen:    { full: ['weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen'], partizip: 'gewusst' },
    geben:     { du: 'gibst', er: 'gibt', partizip: 'gegeben' },
    nehmen:    { du: 'nimmst', er: 'nimmt', partizip: 'genommen' },
    sehen:     { du: 'siehst', er: 'sieht', partizip: 'gesehen' },
    lesen:     { du: 'liest', er: 'liest', partizip: 'gelesen' },
    essen:     { du: 'isst', er: 'isst', partizip: 'gegessen' },
    sprechen:  { du: 'sprichst', er: 'spricht', partizip: 'gesprochen' },
    helfen:    { du: 'hilfst', er: 'hilft', partizip: 'geholfen' },
    treffen:   { du: 'triffst', er: 'trifft', partizip: 'getroffen' },
    vergessen: { du: 'vergisst', er: 'vergisst', partizip: 'vergessen' },
    empfehlen: { du: 'empfiehlst', er: 'empfiehlt', partizip: 'empfohlen' },
    gefallen:  { du: 'gefällst', er: 'gefällt', partizip: 'gefallen' },
    schlafen:  { du: 'schläfst', er: 'schläft', partizip: 'geschlafen' },
    fahren:    { du: 'fährst', er: 'fährt', partizip: 'gefahren', aux: 'sein' },
    laufen:    { du: 'läufst', er: 'läuft', partizip: 'gelaufen', aux: 'sein' },
    tragen:    { du: 'trägst', er: 'trägt', partizip: 'getragen' },
    waschen:   { du: 'wäschst', er: 'wäscht', partizip: 'gewaschen' },
    wachsen:   { du: 'wächst', er: 'wächst', partizip: 'gewachsen', aux: 'sein' },
    schlagen:  { du: 'schlägst', er: 'schlägt', partizip: 'geschlagen' },
    sterben:   { du: 'stirbst', er: 'stirbt', partizip: 'gestorben', aux: 'sein' },
    werfen:    { du: 'wirfst', er: 'wirft', partizip: 'geworfen' },
    backen:    { du: 'bäckst', er: 'bäckt', partizip: 'gebacken' },
    laden:     { du: 'lädst', er: 'lädt', partizip: 'geladen' },
    anfangen:  { partizip: 'angefangen' },          /* stem change via fangen below */
    fangen:    { du: 'fängst', er: 'fängt', partizip: 'gefangen' },
    beginnen:  { partizip: 'begonnen' },
    finden:    { partizip: 'gefunden' },
    trinken:   { partizip: 'getrunken' },
    springen:  { partizip: 'gesprungen', aux: 'sein' },
    schwimmen: { partizip: 'geschwommen', aux: 'sein' },
    schreiben: { partizip: 'geschrieben' },
    bleiben:   { partizip: 'geblieben', aux: 'sein' },
    steigen:   { partizip: 'gestiegen', aux: 'sein' },
    fliegen:   { partizip: 'geflogen', aux: 'sein' },
    ziehen:    { partizip: 'gezogen' },
    schließen: { partizip: 'geschlossen' },
    schießen:  { partizip: 'geschossen' },
    schneiden: { partizip: 'geschnitten' },
    verlieren: { partizip: 'verloren' },
    verstehen: { partizip: 'verstanden' },
    stehen:    { partizip: 'gestanden' },
    gehen:     { partizip: 'gegangen', aux: 'sein' },
    kommen:    { partizip: 'gekommen', aux: 'sein' },
    liegen:    { partizip: 'gelegen' },
    sitzen:    { partizip: 'gesessen' },
    denken:    { partizip: 'gedacht' },
    bringen:   { partizip: 'gebracht' },
    bitten:    { partizip: 'gebeten' },
    bekommen:  { partizip: 'bekommen' },
    gewinnen:  { partizip: 'gewonnen' },
    heißen:    { partizip: 'geheißen' },
    reiten:    { partizip: 'geritten', aux: 'sein' },
    rufen:     { partizip: 'gerufen' },
    bieten:    { partizip: 'geboten' },
    scheinen:  { partizip: 'geschienen' },
    riechen:   { partizip: 'gerochen' },
    schieben:  { partizip: 'geschoben' },
    tun:       { full: ['tue', 'tust', 'tut', 'tun', 'tut', 'tun'], partizip: 'getan' },
    unterschreiben: { partizip: 'unterschrieben' }
  };

  var INSEPARABLE = /^(be|emp|ent|er|ge|miss|ver|zer)/;
  /* ge- here is part of the stem, not an inseparable prefix. */
  var GE_STEM = { gehen: 1, geben: 1 };

  function stemOf(infinitive) {
    if (/en$/.test(infinitive)) return infinitive.slice(0, -2);
    if (/n$/.test(infinitive)) return infinitive.slice(0, -1);
    return infinitive;
  }

  /* Stems ending in -d/-t, or consonant (not l/r/m/n) + -m/-n, insert -e-
     (arbeiten -> du arbeitest, öffnen -> du öffnest). */
  function needsE(stem) {
    return /[dt]$/.test(stem) || /(?:ch|[^aeiouäöülrmnh])[mn]$/.test(stem);
  }
  /* Stems ending in a sibilant take -t instead of -st for du
     (heißen -> du heißt, tanzen -> du tanzt). */
  function sibilant(stem) {
    return /(s|ß|x|z)$/.test(stem);
  }

  function regularPresent(infinitive) {
    var stem = stemOf(infinitive);
    var e = needsE(stem) ? 'e' : '';
    return [
      stem + 'e',
      stem + e + (sibilant(stem) && !e ? 't' : 'st'),
      stem + e + 't',
      infinitive,
      stem + e + 't',
      infinitive
    ];
  }

  function regularPartizip(infinitive) {
    var stem = stemOf(infinitive);
    var e = needsE(stem) ? 'e' : '';
    if (/ieren$/.test(infinitive)) return stem + 't';            /* studiert */
    if (INSEPARABLE.test(infinitive) && !GE_STEM[infinitive]) return stem + e + 't'; /* besucht, erklärt */
    return 'ge' + stem + e + 't';                                /* gemacht, gearbeitet */
  }

  /* Conjugate one infinitive (without reflexive pronoun / separable split
     handled by conjugateVerb). Returns {present:[6], partizip, aux, note}. */
  function conjugateBase(infinitive) {
    var irr = IRREGULAR[infinitive];
    var present;
    if (irr && irr.full) {
      present = irr.full.slice();
    } else {
      present = regularPresent(infinitive);
      if (irr) {
        if (irr.du) present[1] = irr.du;
        if (irr.er) present[2] = irr.er;
      }
    }
    var partizip = irr && 'partizip' in irr ? irr.partizip : regularPartizip(infinitive);
    var aux = (irr && irr.aux) || (SEIN[infinitive] ? 'sein' : 'haben');
    return { present: present, partizip: partizip, aux: aux, note: (irr && irr.note) || '' };
  }

  /* Irregular = conjugation does not follow the regular rule: listed in
     IRREGULAR (stem change, modal, sein/haben/werden, strong Partizip II),
     or a separable compound whose base verb is irregular (ankommen from
     kommen). Separability alone is NOT irregularity: abholen, aufmachen,
     einkaufen conjugate regularly, so they count as regular. A sein
     auxiliary alone (passieren, reisen) is regular too. */
  function isIrregularVerb(entry) {
    var infinitive = String(entry || '').trim().replace(/^sich\s+/i, '');
    if (IRREGULAR[infinitive]) return true;
    var prefix = SEPARABLE[infinitive];
    return !!(prefix && IRREGULAR[infinitive.slice(prefix.length)]);
  }

  /* Conjugate a vocabulary entry such as "aufstehen", "sich treffen",
     "fernsehen". Returns display-ready forms:
     { infinitive, reflexive, separable, irregular, present:[6 strings],
       perfekt: "ist aufgestanden" | "hat gemacht" | "—", note }
     Separable present forms are written cleanly as "hole ab" (the UI
     highlights the trailing prefix); no ellipsis dots. */
  function conjugateVerb(entry) {
    var text = String(entry || '').trim();
    var reflexive = false;
    if (/^sich\s+/i.test(text)) {
      reflexive = true;
      text = text.replace(/^sich\s+/i, '');
    }
    var infinitive = text;
    var prefix = SEPARABLE[infinitive] || null;
    var result;

    if (prefix) {
      var base = infinitive.slice(prefix.length);
      var baseForms = conjugateBase(base);
      var present = baseForms.present.map(function (form) { return form + ' ' + prefix; });
      var partizip;
      if (IRREGULAR[infinitive] && IRREGULAR[infinitive].partizip) {
        partizip = IRREGULAR[infinitive].partizip;
      } else if (baseForms.partizip && baseForms.partizip.indexOf('ge') === 0) {
        partizip = prefix + baseForms.partizip;                 /* auf + gestanden */
      } else if (baseForms.partizip) {
        partizip = prefix + 'ge' + baseForms.partizip;          /* fallback, should not happen */
      } else {
        partizip = null;
      }
      var aux = SEIN[infinitive] ? 'sein' : baseForms.aux;
      /* Compounds keep the base auxiliary unless listed in SEIN:
         anziehen -> hat angezogen, ausziehen (move out) -> ist ausgezogen. */
      result = { present: present, partizip: partizip, aux: aux, note: baseForms.note };
    } else {
      result = conjugateBase(infinitive);
    }

    if (reflexive) {
      result.present = result.present.map(function (form, i) {
        if (prefix) {
          /* "stehe auf" -> "stehe mich auf" */
          return form.slice(0, form.length - prefix.length) + REFLEXIVE[i] + ' ' + prefix;
        }
        return form + ' ' + REFLEXIVE[i];
      });
    }

    var auxForm = result.aux === 'sein' ? 'ist' : 'hat';
    return {
      infinitive: (reflexive ? 'sich ' : '') + infinitive,
      reflexive: reflexive,
      separable: prefix,
      irregular: isIrregularVerb(infinitive),
      present: result.present,
      partizip: result.partizip,
      aux: result.aux,
      perfekt: result.partizip ? auxForm + ' ' + (reflexive ? 'sich ' : '') + result.partizip : '—',
      note: result.note || ''
    };
  }

  /* ---- Adjectives ---------------------------------------------------- */

  /* Irregular / umlaut / non-gradable adjectives in the vocabulary.
     [comparative, superlative without "am"] or null = no comparison. */
  var ADJECTIVE_FORMS = {
    gut: ['besser', 'besten'],
    viel: ['mehr', 'meisten'],
    wenig: ['weniger', 'wenigsten'],
    gern: ['lieber', 'liebsten'],
    lieb: ['lieber', 'liebsten'],
    rot: ['röter', 'rötesten'],
    hoch: ['höher', 'höchsten'],
    nah: ['näher', 'nächsten'],
    groß: ['größer', 'größten'],
    alt: ['älter', 'ältesten'],
    warm: ['wärmer', 'wärmsten'],
    kalt: ['kälter', 'kältesten'],
    lang: ['länger', 'längsten'],
    kurz: ['kürzer', 'kürzesten'],
    jung: ['jünger', 'jüngsten'],
    stark: ['stärker', 'stärksten'],
    hart: ['härter', 'härtesten'],
    krank: ['kränker', 'kränksten'],
    gesund: ['gesünder', 'gesündesten'],
    schwarz: ['schwärzer', 'schwärzesten'],
    dunkel: ['dunkler', 'dunkelsten'],
    teuer: ['teurer', 'teuersten'],
    sauer: ['saurer', 'sauersten'],
    nass: ['nasser', 'nassesten'],
    offen: ['offener', 'offensten'],
    müde: ['müder', 'müdesten'],
    leise: ['leiser', 'leisesten'],
    frei: ['freier', 'freisten'],
    frisch: ['frischer', 'frischesten'],
    neu: ['neuer', 'neuesten'],
    früh: ['früher', 'frühesten'],
    /* No comparative/superlative in normal A1 use: */
    rosa: null, lila: null, deutsch: null, verheiratet: null,
    geschlossen: null, kaputt: null, 'möbliert': null, gebraucht: null,
    super: null, links: null, rechts: null, recht: null
  };

  function regularAdjective(base) {
    return [base + 'er',
      'am ' + base + (!/isch$/.test(base) && /(d|t|s|ß|x|z|sch)$/.test(base) ? 'esten' : 'sten')];
  }

  /* Irregular adjective = comparison differs from the regular rule (gut ->
     besser, umlaut set alt/warm/..., e-drop dunkel/teuer, müde/neu/frisch)
     or there is no comparison at all (rosa, kaputt, ...). Overrides that
     merely spell out the regular result (frei, nass, offen, lieb, wenig) count
     as regular. */
  function isIrregularAdjective(entry) {
    var base = String(entry || '').trim();
    if (!Object.prototype.hasOwnProperty.call(ADJECTIVE_FORMS, base)) return false;
    var known = ADJECTIVE_FORMS[base];
    if (!known) return true;
    var regular = regularAdjective(base);
    return known[0] !== regular[0] || 'am ' + known[1] !== regular[1];
  }

  function adjectiveForms(entry) {
    var base = String(entry || '').trim();
    var irregular = isIrregularAdjective(base);
    if (Object.prototype.hasOwnProperty.call(ADJECTIVE_FORMS, base)) {
      var known = ADJECTIVE_FORMS[base];
      if (!known) {
        return { base: base, comparative: '—', superlative: '—', irregular: true,
                 note: 'No comparative/superlative in normal use.' };
      }
      return { base: base, comparative: known[0], superlative: 'am ' + known[1],
               irregular: irregular, note: '' };
    }
    /* Regular: +er / am +sten, with -e- after d, t, s, ß, x, z, sch
       (interessant -> am interessantesten, heiß -> am heißesten). */
    var regular = regularAdjective(base);
    return { base: base, comparative: regular[0], superlative: regular[1],
             irregular: false, note: '' };
  }

  /* Split vocabulary entries into irregular-first / regular groups for the
     forms tables. Input order (alphabetical) is preserved within each
     group. `kind` is 'verbs' or 'adjectives'. */
  function groupByRegularity(entries, kind) {
    var test = kind === 'adjectives' ? isIrregularAdjective : isIrregularVerb;
    var irregular = [], regular = [];
    (entries || []).forEach(function (entry) {
      (test(entry && entry.german) ? irregular : regular).push(entry);
    });
    return { irregular: irregular, regular: regular };
  }

  var api = {
    PERSONS: PERSONS,
    conjugateVerb: conjugateVerb,
    adjectiveForms: adjectiveForms,
    isIrregularVerb: isIrregularVerb,
    isIrregularAdjective: isIrregularAdjective,
    groupByRegularity: groupByRegularity,
    irregularCount: Object.keys(IRREGULAR).length,
    separableCount: Object.keys(SEPARABLE).length
  };

  global.DD_FORMS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
