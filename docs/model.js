(function () {
  'use strict';
  const sections = ['Nouns', 'Verbs', 'Adjectives & small words', 'Numbers, time & sounds',
    'Cases & endings', 'Grammar & sentences'];
  const labels = ['Nouns', 'Verbs', 'Adjectives', 'Time & sounds', 'Cases', 'Grammar'];
  const { cards, week } = globalThis.DD_CONTENT;
  const { bank, courseBank, daily } = globalThis.DD_LESSONS;
  const clean = globalThis.AnkiCore.clean;
  const byId = new Map(cards.map(card => [card.id, card]));
  const plain = value => clean(value).replace(/[“”]/g, '"').replace(/[’‘]/g, "'").toLowerCase();
  const single = value => value?.split(/\s*[,;/]\s*/)[0]?.trim();
  const upper = value => value[0]?.toUpperCase() + value.slice(1);
  const withoutHint = value => value.replace(/\s*\([^()]*\)/g, '').trim();
  const pairKey = pair => plain(withoutHint(pair.de)).replace(/[.!?]/g, '');
  const defaultSettings = { goal: 20, size: 60, cutoff: 4, rate: 0.92, voice: '', auto: false, courseStart: '' };
  const empty = () => ({ version: 2, settings: { ...defaultSettings }, days: {}, anki: {}, extra: {},
    notes: {}, sessions: [], reviews: {}, drafts: {}, resumeKey: '', studyDate: '' });
  const cardKey = card => [card.section, plain(card.front), plain(card.back)].join('|');
  const deckIndex = new Map(cards.map(c => [cardKey(c), c]));
  const catalog = state => [...cards, ...Object.values(state.extra)];
  const cardFrom = (state, id) => byId.get(id) ?? state.extra[id];
  const dateKey = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((n, i) => i ? String(n).padStart(2, '0') : n).join('-');
  function dayOf(timestamp = Date.now(), cutoff = 4) {
    const value = new Date(timestamp);
    if (value.getHours() < cutoff) value.setDate(value.getDate() - 1);
    return dateKey(value);
  }
  function shift(day, delta) {
    const value = new Date(day + 'T12:00:00');
    value.setDate(value.getDate() + delta);
    return dateKey(value);
  }
  function validDate(value) {
    if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
  }
  function studyWeek(date, start) {
    const offset = (Date.parse(date) - Date.parse(start)) / 86400000;
    const index = Math.floor(offset / 7);
    const first = shift(start, 7 * index);
    const dates = Array.from({ length: 7 }, (_, day) => shift(first, day));
    return { index, first, last: dates[6], dates, day: dates.indexOf(date), lessons: daily[index] ?? [] };
  }
  function wordOf(card) {
    if (card.word?.[0] && card.word?.[1]) return card.word;
    const recognition = card.front.match(/^What does [“"](.+?)[”"] mean/i);
    if (recognition) return [recognition[1], card.back];
    const production = card.front.match(/^Say [“"](.+?)[”"] in German/i);
    if (production && card.section < 3) return [card.back, production[1]];
    if (card.section === 3 && /^(Write \d+ in German|Say \d\d:\d\d in)/.test(card.front)) {
      return [card.back, card.front.match(/\d+(?::\d+)?/)[0]];
    }
    return null;
  }
  function workbookSection(en, de) {
    const german = single(de);
    return /^(der|die|das)\s/i.test(german) ? 0 :
      /^\d+$/.test(en) ? 3 : /^to\s/i.test(en) ? 1 : /[.!?]$/.test(german) ? 5 : 2;
  }
  function workbookCard(entry) {
    const { en, de, sound, deSentence, enSentence, day } = entry;
    const german = single(de);
    const section = workbookSection(en, de);
    const forms = section === 0 && de !== german ? de.slice(de.indexOf(',') + 1).trim() : '';
    const detail = [forms ? 'Plural: ' + forms : '', sound].filter(Boolean).join(' · ');
    return { id: 'week:' + stable(en + '|' + de), section, front: en, back: de, detail, day, tag: 'Week 1',
      word: [german, en], example: deSentence && enSentence ? { de: deSentence, en: enSentence } : undefined };
  }
  function display(card) {
    const word = wordOf(card);
    if (word) return { german: word[0], title: word[0], meaning: word[1] };
    if (card.example) return { title: card.front, meaning: card.back, german: card.example.de };
    const sounds = sampleSounds(card).join(', ');
    if (sounds) return { title: card.front, meaning: card.back, german: sounds };
    const shortGerman = /^[\p{L} -]+$/u.test(card.back) && card.back.length < 32 &&
      /article|pronoun|ending|conjugat|present tense/i.test(card.front);
    return { title: card.front, meaning: card.back, german: shortGerman ? card.back : '' };
  }
  function familyOf(card, word = wordOf(card)) {
    const tag = [card.tag, card.front].join(' ').toLowerCase();
    const head = word?.[0]?.split(' ')[0]?.toLowerCase();
    switch (card.section) {
      case 0: return /\bplural\b/i.test(card.detail) ? 'nouns-pl' : ({ der: 'nouns-m', die: 'nouns-f', das: 'nouns-n' })[head] || 'nouns-n';
      case 1: return /separab|aufwachen|aufstehen|einkaufen|ankommen|anrufen|abholen|mitbringen/.test(tag) ? 'separable' : 'present';
      case 2: return /small word|connector|conjunction/.test(tag) ? 'connectors' : 'adjectives';
      case 3: return /time|clock|halb|viertel|say \d\d:/.test(tag) ? 'time' :
        /number|write \d+|ordinal/.test(tag) ? 'numbers' : 'sounds';
      case 4: return /location|destination|two-way/.test(tag) ? 'location' : /adjective ending/.test(tag) ? 'endings' :
        /dative/.test(tag) ? 'dative' : /accusative/.test(tag) ? 'accusative' : 'endings';
      default: return /perfect|perfekt/.test(tag) ? 'perfect' : /position|word order/.test(tag) ? 'order' :
        /negat/.test(tag) ? 'negation' : /modal/.test(tag) ? 'modal' : /separab/.test(tag) ? 'separable' :
        /question/.test(tag) ? 'questions' : /dative/.test(tag) ? 'dative' : /accusative/.test(tag) ? 'accusative' : 'present';
    }
  }
  function settingsFrom(value) {
    const int = (input, min, max, fallback) => Number.isInteger(Number(input)) && input !== '' && Number(input) >= min && Number(input) <= max
      ? Number(input) : fallback;
    return { goal: int(value?.goal, 1, 100, 20), size: [50, 60, 70].includes(Number(value?.size)) ? Number(value.size) : 60,
      cutoff: int(value?.cutoff, 0, 12, 4), rate: [0.72, 0.92, 1].includes(Number(value?.rate)) ? Number(value.rate) : 0.92,
      voice: typeof value?.voice === 'string' ? value.voice.slice(0, 300) : '', auto: value?.auto === true,
      courseStart: validDate(value?.courseStart) ? value.courseStart : '' };
  }
  function matchRecord(state, record) {
    const known = byId.get(record.guid) ?? deckIndex.get(cardKey(record));
    if (known) return known.id;
    const id = 'import:' + record.guid;
    state.extra[id] = { ...record, id };
    return id;
  }
  function validCard(card) {
    return card && typeof card.guid === 'string' && card.guid.length > 0 && card.guid.length < 100 &&
      Number.isSafeInteger(card.ankiId) && Number.isInteger(card.section) && card.section >= 0 && card.section < 6 &&
      typeof card.front === 'string' && typeof card.back === 'string' && card.front.length <= 10000 && card.back.length <= 10000;
  }
  function mergeAnki(state, records) {
    if (records?.format !== 'deutsch-daily-anki' || records.version !== 1 || !Array.isArray(records.cards) || !Array.isArray(records.events)) {
      throw new Error('Choose a German A1 Anki package or a Deutsch Daily activity JSON file.');
    }
    if (records.cards.length > 15000 || records.events.length > 80000) throw new Error('This activity export is too large. Export only German A1.');
    const mapping = new Map();
    for (const row of records.cards.filter(validCard)) {
      const record = { ...row };
      for (const key of ['front', 'back', 'detail', 'source', 'tag']) record[key] = clean(row[key]).slice(0, 10000);
      if (record.front && record.back) mapping.set(record.ankiId, matchRecord(state, record));
    }
    if (!mapping.size) throw new Error('No usable cards found in the six German A1 sections.');
    let added = 0;
    let events = 0;
    for (const row of records.events) {
      const id = mapping.get(row?.cardId);
      if (!id || !Number.isSafeInteger(row.at) || row.at < 946684800000 || row.at > 7258118400000 ||
        !Number.isInteger(row.ease) || row.ease < 1 || row.ease > 4) continue;
      const key = row.at + '|' + id;
      if (!Object.hasOwn(state.anki, key)) added++;
      state.anki[key] = { at: row.at, id, ease: row.ease, fresh: row.type === 0 && Number(row.lastIvl) === 0 };
      events++;
    }
    return { cards: mapping.size, added, events };
  }
  function timeline(state) {
    const days = {};
    const seen = new Set();
    for (const item of Object.values(state.anki).sort((a, b) => a.at - b.at)) {
      if (!cardFrom(state, item.id)) continue;
      const date = dayOf(item.at, state.settings.cutoff);
      const day = (days[date] ??= { cards: new Map(), answers: 0 });
      const current = day.cards.get(item.id);
      const status = current || ((item.fresh && !seen.has(item.id)) ? 'new' : 'review');
      day.cards.set(item.id, status);
      day.answers++;
      seen.add(item.id);
    }
    return days;
  }
  function activity(state, date, history = timeline(state)) {
    const tracked = history[date];
    const statuses = new Map(tracked?.cards);
    for (const id of state.days[date] ?? []) if (!statuses.has(id) && cardFrom(state, id)) statuses.set(id, 'manual');
    const totals = sections.map(() => ({ new: 0, review: 0, manual: 0 }));
    const active = Array.from(statuses, ([id, status]) => {
      const card = cardFrom(state, id);
      totals[card.section][status]++;
      return { ...card, status };
    });
    return { cards: active, totals, answers: tracked?.answers ?? 0 };
  }

  function stable(text) {
    let value = 2166136261;
    for (const letter of text) {
      value = Math.imul(value ^ letter.charCodeAt(0), 16777619);
    }
    return value >>> 0;
  }
  const order = (items, seed, key = item => item.de) => items.slice().sort((a, b) =>
    stable(seed + key(a)) - stable(seed + key(b)));
  const pickSections = items => {
    const groups = sections.map((_, i) => items.filter(item => item.section === i));
    const output = [];
    for (let offset = 0; groups.some(bucket => offset < bucket.length); offset++) {
      for (const bucket of groups) if (bucket[offset]) output.push(bucket[offset]);
    }
    return output;
  };
  function makePair(card, en, de, focus, variants, note) {
    return { en, de, focus, variants, section: card.section, family: familyOf(card), cardId: card.id, note,
      source: card.source };
  }
  function sampleSounds(card) {
    if (card.section !== 3) return [];
    const matches = card.front.match(/^How is .+? \(([^()]+)\)/)?.[1] ??
      card.front.match(/^Say or describe the sound .+? in (.+?)\.$/)?.[1];
    return matches ? tokens(matches) : [];
  }
  function patternExample(card) {
    const form = card.back.split(' ')[0];
    const front = card.front;
    const possessive = front.match(/^Possessive for (.+) with a (masculine|feminine|neuter|plural) noun in the (nominative|accusative|dative)/);
    if (possessive) {
      const [, speaker, gender, role] = possessive;
      const german = { masculine: 'Hund', feminine: 'Tasche', neuter: 'Buch',
        plural: role === 'dative' ? 'Kindern' : 'Kinder' }[gender];
      const english = { masculine: 'dog', feminine: 'bag', neuter: 'book', plural: 'children' }[gender];
      const person = { ich: 'my', du: 'your', 'er / es': 'his', 'sie (she / they)': 'her',
        wir: 'our', 'ihr (you all)': 'your', 'Sie (formal you)': 'your' }[speaker];
      if (!person) return null;
      const hint = { du: ' (Informal singular)', 'ihr (you all)': ' (Informal plural)', 'Sie (formal you)': ' (Formal)' }[speaker] ?? '';
      const target = person + ' ' + english;
      const phrase = form + ' ' + german;
      const note = 'The possessive determiner matches the case and gender or number of the noun.';
      if (role === 'nominative') {
        return makePair(card, upper(target) + (gender === 'plural' ? ' are' : ' is') + ' here.' + hint,
          upper(phrase) + (gender === 'plural' ? ' sind' : ' ist') + ' hier.', form, [], note);
      }
      return role === 'accusative'
        ? makePair(card, 'I see ' + target + '.' + hint, 'Ich sehe ' + phrase + '.', form, [], note)
        : makePair(card, 'I am coming with ' + target + '.' + hint, 'Ich komme mit ' + phrase + '.', form, [], note);
    }
    const negative = front.match(/^Form of kein for (masculine|feminine|neuter|plural) in the dative/);
    if (negative) {
      const [noun, meaning] = { masculine: ['Freund', 'friend'], feminine: ['Tasche', 'bag'],
        neuter: ['Auto', 'car'], plural: ['Kindern', 'children'] }[negative[1]];
      return makePair(card, 'I am coming with no ' + meaning + '. (Use mit and a form of kein.)',
        'Ich komme mit ' + form + ' ' + noun + '.', form, [], 'Mit takes the dative.');
    }
    const calendar = {
      'am Montag': ['I work on Monday.', 'Ich arbeite am Montag.'],
      'am Wochenende': ['We cook on the weekend.', 'Wir kochen am Wochenende.'],
      'im Januar': ['Anna is coming in January.', 'Anna kommt im Januar.'],
      'im Sommer': ['We are going to Berlin in summer. (By transport)', 'Wir fahren im Sommer nach Berlin.'],
      'um 9 Uhr': ['I start at nine. (Write the time as a digit.)', 'Ich fange um 9 Uhr an.']
    };
    if (front.startsWith('Choose am, im, or um:') && Object.hasOwn(calendar, card.back)) {
      const [en, de] = calendar[card.back];
      return { ...makePair(card, en, de, form, [], 'Use am with days, im with months or seasons, and um with clock times.'), family: 'time' };
    }
    if (front === 'Personal pronoun for “it” in the dative?') {
      return makePair(card, 'The child is here. I give it the book. (Use a pronoun for the child.)',
        'Das Kind ist hier. Ich gebe ihm das Buch.', 'ihm', [], 'Kind is neuter. The dative pronoun is ihm.');
    }
    const sounds = sampleSounds(card).map(plain);
    const matched = bank.find(item => item.family === 'sounds' && sounds.includes(plain(item.focus)));
    return matched ? { ...matched, cardId: card.id, note: card.back, source: card.source } : null;
  }
  function pairsFor(card) {
    const word = wordOf(card);
    const result = [];
    if (card.example?.en && card.example?.de && !/undefined/.test(card.example.en + card.example.de)) {
      result.push(makePair(card, card.example.en, card.example.de, word?.[0], card.example.alternatives, card.detail));
    }
    if (word && card.section === 0) {
      const [de, raw] = word;
      const en = single(raw)?.replace(/\s*\([^)]*\)/g, '');
      if (en && /^(der|die|das) [\p{L} -]+$/u.test(de)) {
        const plural = /\bplural\b/i.test(card.detail);
        const verb = plural ? 'sind' : 'ist';
        const englishVerb = plural || /^(glasses|scissors|trousers|pants|vegetables)$/i.test(en) ? 'are' : 'is';
        for (const [deAdverb, enAdverb] of [['hier', 'here'], ['dort', 'over there']]) {
          result.push(makePair(card, 'The ' + en + ' ' + englishVerb + ' ' + enAdverb + '.',
            upper(de) + ' ' + verb + ' ' + deAdverb + '.', de, [], card.detail));
        }
      }
    }
    if (!result.length) {
      const example = patternExample(card);
      if (example) return [example];
      const family = familyOf(card);
      const match = bank.find(item => item.family === family && plain(item.focus) === plain(word?.[0]));
      if (match) result.push({ ...match, cardId: card.id, source: card.source, section: card.section });
    }
    return result;
  }
  const weekBank = week.filter(item => item.enSentence && item.deSentence && /[.!?]$/.test(item.deSentence))
    .filter(item => !/ - |…|\.\.\./.test(item.deSentence))
    .map(item => {
      const word = single(item.de);
      const section = /^(der|die|das)\s/.test(word) ? 0 : /^(?:\d+|null|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn)\b/.test(word) ? 3 : 5;
      const family = section === 0 ? familyOf({ section, detail: '' }, [word]) : section === 3 ? 'numbers'
        : item.deSentence.endsWith('?') ? 'questions' : 'present';
      return { en: item.enSentence, de: item.deSentence, focus: word, family, section, note: 'Week 1 practice', week: 0, day: item.day - 1 };
    });
  const supplements = [...bank, ...weekBank];
  const courseExamples = [...courseBank, ...weekBank];
  function lessonPairs(course, date) {
    const topics = daily[course.week]?.[course.day]?.topics ?? [];
    const unique = new Map();
    const sources = topics.length ? [
      courseExamples.filter(pair => pair.week === course.week && (pair.day === course.day || topics.includes(pair.family))),
      order(courseExamples.concat(bank).filter(pair => topics.includes(pair.family)), date),
      courseExamples.filter(pair => pair.week === course.week)
    ] : [order(supplements.concat(courseBank), date)];
    for (const pair of sources.flatMap(pool => pickSections(pool))) {
      if (!unique.has(pairKey(pair))) unique.set(pairKey(pair), pair);
    }
    return Array.from(unique.values());
  }

  function tokens(value) {
    return value.match(/[\p{L}\p{M}0-9]+(?:[-’'][\p{L}\p{M}0-9]+)*/gu) ?? [];
  }
  function orderTiles(question) {
    const original = tokens(question.pair.de);
    const tiles = original.map((word, index) => [word, index]);
    for (let index = tiles.length - 1; index > 0; index--) {
      const picked = stable(question.key + '|' + index) % (index + 1);
      [tiles[index], tiles[picked]] = [tiles[picked], tiles[index]];
    }
    if (tiles.every(([word], index) => word === original[index])) {
      const different = original.findIndex(word => word !== original[0]);
      if (different > 0) [tiles[0], tiles[different]] = [tiles[different], tiles[0]];
    }
    return tiles;
  }
  function makeQuestion(pair, direction, format, origin) {
    let kind = direction === 'de-en' ? 'to-en' : 'to-de';
    let prompt = direction === 'de-en' ? pair.de : pair.en;
    let answers = direction === 'de-en' ? [withoutHint(pair.en)] : [pair.de, ...(pair.variants ?? [])];
    let mask = '';
    if (format === 'listen') {
      kind = 'listen';
      prompt = '';
      answers = [pair.de];
    }
    if (format === 'order') {
      kind = 'order';
      prompt = pair.en;
      answers = [pair.de];
    }
    if (format === 'gap') {
      const words = tokens(pair.de);
      const focus = tokens(pair.focus ?? '').at(-1);
      const index = words.findIndex(word => plain(word) === plain(focus));
      const missing = index < 0 ? words.at(-1) : words[index];
      if (missing) {
        prompt = pair.de.replace(/[\p{L}\p{M}0-9]+(?:[-’'][\p{L}\p{M}0-9]+)*/gu, word => {
          if (mask || plain(word) !== plain(missing)) return word;
          mask = word;
          return '_____';
        });
        kind = 'gap';
        answers = [mask];
      }
    }
    return { pair, kind, prompt, answers, mask, origin, key: pairKey(pair) };
  }
  function dueReviews(state, date) {
    return Object.values(state.reviews).filter(item => item.date <= date)
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  function build(state, active, date, preferences) {
    const { size, direction, format, retry, weekly, course, reviewDate = date } = preferences;
    const seed = date + '|' + state.sessions.length;
    const chosen = [];
    const seen = new Set();
    function add(pairs, origin, max) {
      for (const pair of pairs) {
        if (chosen.length >= max) break;
        if (seen.has(pairKey(pair))) continue;
        seen.add(pairKey(pair));
        chosen.push({ pair, origin });
      }
    }
    const families = new Set(active.map(card => familyOf(card)));
    const lessons = course ? daily[course.week] ?? [] : [];
    const topics = new Set((weekly ? lessons : [lessons[course?.day]]).flatMap(lesson => lesson?.topics ?? []));
    const studiedIds = new Set(active.map(card => card.id));
    const due = dueReviews(state, reviewDate).map(item => item.pair).filter(pair =>
      retry || !preferences.scoped || studiedIds.has(pair.cardId) ||
      (!pair.cardId && topics.has(pair.family) && (pair.week === undefined || pair.week === course?.week)));
    if (retry) add(due, 'retry', Math.min(70, due.length));
    else {
      add(due, 'retry', Math.min(14, Math.floor(size * .23)));
      const grouped = order(active.map(card => ({ section: card.section, id: card.id, pairs: pairsFor(card) })), seed, item => item.id);
      for (let slot = 0; slot < 3; slot++) {
        add(pickSections(grouped.flatMap(item => item.pairs[slot] ? [item.pairs[slot]] : [])),
          weekly ? 'weekly' : 'studied', size);
      }
      if (lessons.length) {
        const weekPairs = courseExamples.filter(pair => pair.week === course.week);
        const onTopic = pair => (pair.day !== undefined && pair.day === course.day) || topics.has(pair.family);
        add(pickSections(order(weekPairs.filter(onTopic), seed)), 'course', size);
        add(pickSections(order(courseExamples.concat(bank).filter(pair => topics.has(pair.family)), seed)), 'course', size);
        add(pickSections(order(weekPairs, seed)), 'course', size);
      }
      add(pickSections(order(supplements.filter(item => families.has(item.family)), seed)), 'supplemental', size);
      add(pickSections(order(supplements, seed)), 'supplemental', size);
    }
    return chosen.map(({ pair, origin }, index) => makeQuestion(pair,
      direction === 'mixed' ? (index % 2 === 0 ? 'en-de' : 'de-en') : direction, format, origin));
  }
  function grade(question, value) {
    const normalize = text => text.normalize('NFC').replace(/[’‘]/g, "'")
      .replace(/[.!?,;:"“”„]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
    const cleanEnglish = text => normalize(text).replace(/\b(i'm|we're|you're|they're|he's|she's|it's|can't|don't|doesn't|isn't|aren't)\b/g,
      match => ({ "i'm": 'i am', "we're": 'we are', "you're": 'you are', "they're": 'they are', "he's": 'he is',
        "she's": 'she is', "it's": 'it is', "can't": 'cannot', "don't": 'do not', "doesn't": 'does not',
        "isn't": 'is not', "aren't": 'are not' })[match]);
    const standard = question.kind === 'to-en' ? cleanEnglish : normalize;
    return Boolean(value.trim()) && question.answers.some(answer => standard(answer) === standard(value));
  }
  function insertRelated(draft, question, state) {
    if (draft.index + 1 >= draft.questions.length || question.origin === 'related') return false;
    const seen = new Set([...draft.questions.map(q => q.key), ...(draft.replaced ?? [])]);
    const card = question.pair.cardId && cardFrom(state, question.pair.cardId);
    const related = [...(card ? pairsFor(card) : []), ...supplements.concat(courseBank)
      .filter(item => item.family === question.pair.family)];
    const next = related.find(item => !seen.has(pairKey(item)));
    const upcoming = draft.questions.findIndex((q, index) => index > draft.index && q.pair.family === question.pair.family);
    const target = Math.min(draft.index + 3, draft.questions.length - 1);
    if (upcoming > -1 && (upcoming <= target || !next)) {
      const [match] = draft.questions.splice(upcoming, 1);
      draft.questions.splice(Math.min(upcoming, target), 0, { ...match, origin: 'related' });
      return true;
    }
    if (!next) return false;
    let replace = draft.questions.findLastIndex((q, index) => index > draft.index && q.origin === 'supplemental');
    if (replace < 0) replace = draft.questions.findLastIndex((q, index) => index > draft.index && ['studied', 'weekly', 'course'].includes(q.origin));
    if (replace < 0) return false;
    const [removed] = draft.questions.splice(replace, 1);
    (draft.replaced ??= []).push(removed.key);
    const direction = removed.kind === 'to-en' ? 'de-en' : 'en-de';
    draft.questions.splice(target, 0, makeQuestion(next, direction, draft.format, 'related'));
    return true;
  }
  function schedule(state, date, question, feedback) {
    const old = state.reviews[question.key];
    if (feedback.rating === 'hard' || !feedback.correct) {
      state.reviews[question.key] = { pair: question.pair, date: shift(date, 1), stage: 0 };
      return;
    }
    if (!feedback.rating && (!old || old.date > date)) return;
    const stage = old && old.date <= date ? old.stage + 1 : old?.stage ?? 0;
    if (stage > 3) {
      delete state.reviews[question.key];
      return;
    }
    const nextStage = Math.max(stage, feedback.rating === 'easy' ? 2 : 1);
    state.reviews[question.key] = { pair: question.pair, date: shift(date, [1, 3, 7, 14][nextStage]), stage: nextStage };
  }
  function parseText(state, text) {
    const index = new Map();
    for (const card of catalog(state)) {
      const key = plain(card.front);
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(card);
    }
    const ids = new Set();
    let unknown = 0;
    for (const row of text.replace(/^\ufeff/, '').split(/\r?\n/)) {
      if (!row.trim() || row.trimStart().startsWith('#')) continue;
      const fields = row.split('\t').map(text => clean(text.replace(/^"(.*)"$/, '$1').replace(/""/g, '"')));
      const position = fields.findIndex(field => index.has(plain(field)));
      let candidates = index.get(plain(fields[position])) ?? [];
      if (candidates.length > 1) candidates = candidates.filter(item => plain(item.back) === plain(fields[position + 1]));
      if (candidates.length === 1) ids.add(candidates[0].id);
      else if (fields.length >= 5 && fields[0] && fields[1] && /A1_Week1|\bDay\d+\b/i.test(row)) {
        const [en, de, sound, deSentence, enSentence, tags] = fields;
        const card = workbookCard({ en, de, sound, deSentence, enSentence, day: Number(tags?.match(/Day(\d+)/i)?.[1]) || 1 });
        state.extra[card.id] = card;
        ids.add(card.id);
      } else unknown++;
    }
    return { ids, unknown };
  }

  globalThis.DD = { sections, labels, cards, catalog, cardFrom, display, wordOf, plain, tokens, familyOf, week,
    empty, settingsFrom, dayOf, shift, mergeAnki, timeline, activity, dueReviews, build, grade, insertRelated,
    schedule, parseText, stable, pickSections, studyWeek, validDate, workbookCard, workbookSection, lessonPairs, orderTiles };
})();
