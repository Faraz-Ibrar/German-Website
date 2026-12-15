(function () {
  'use strict';
  const D = globalThis.DD;
  const { daily } = globalThis.DD_LESSONS;
  const cardsPerSection = 7;
  const themes = [
    'der Name|der Vorname|der Familienname|die Frau|der Herr|die Adresse|das Telefon|die Stadt|das Land|heißen|sein|kommen|wohnen|sprechen|kennen|hallo|bitte|danke|gut|schlecht|hier|wo|wie|woher|heute|jeden Tag',
    'der Beruf|der Lehrer|die Lehrerin|der Student|die Firma|das Büro|der Kurs|die Sprache|die Freizeit|die Musik|das Hobby|arbeiten|lernen|wohnen|sprechen|lesen|spielen|schwimmen|haben|gern|interessant|neu|jung|alt|viel',
    'der Apfel|das Brot|die Milch|der Käse|die Suppe|die Tomate|der Markt|der Preis|das Geld|die Schwester|der Bruder|die Familie|kaufen|kosten|bezahlen|essen|trinken|brauchen|kochen|günstig|teuer|frisch|kalt|warm|kein',
    'die Uhr|der Termin|der Kurs|der Tag|die Woche|der Monat|das Wochenende|der Morgen|der Abend|kommen|gehen|arbeiten|treffen|anfangen|anrufen|warten|müssen|können|dürfen|pünktlich|früh|spät|morgen|heute|gleich',
    'der Morgen|das Licht|der Kaffee|die Arbeit|die Schule|das Frühstück|die Mutter|das Buch|die Hausaufgabe|aufstehen|aufwachen|einkaufen|anrufen|mitbringen|warten|helfen|geben|schlafen|müde|schnell|langsam|früh|spät|bitte',
    'die Haltestelle|der Bahnhof|der Bus|der Zug|das Hotel|das Zimmer|die Fahrkarte|die Straße|der Flughafen|die Reise|der Koffer|fahren|ankommen|abfahren|fragen|suchen|buchen|reisen|bleiben|links|rechts|geradeaus|nah|weit|neben',
    'die Wohnung|die Küche|das Schlafzimmer|das Fenster|der Tisch|der Stuhl|das Formular|der Arzt|die Apotheke|der Kopf|die Nachricht|das Wetter|umziehen|wohnen|mieten|helfen|füllen|ausfüllen|schreiben|schicken|warm|kalt|krank|gesund|sauber|klein',
    'das Buch|die Arbeit|der Kurs|die Adresse|die Nummer|die Uhr|die Fahrkarte|der Termin|das Formular|die Nachricht|der Ausweis|lernen|schreiben|verstehen|wiederholen|lesen|fragen|antworten|vergessen|wichtig|richtig|falsch|leicht|schwer|noch'
  ].map(list => new Set(list.split('|').map(D.plain)));
  const additionalWords = [
    [0, 'der Beruf', 'profession'], [0, 'der Preis', 'price'], [0, 'die Haltestelle', 'stop (for buses or trams)'],
    [0, 'die Fahrkarte', 'ticket (for transport)'], [0, 'der Termin', 'appointment'], [0, 'der Ausweis', 'ID card'],
    [0, 'die Nachricht', 'message'], [0, 'die Hausaufgabe', 'homework assignment'], [0, 'die Tomate', 'tomato'],
    [1, 'buchen', 'to book'], [1, 'abfahren', 'to depart'], [1, 'mieten', 'to rent'], [1, 'umziehen', 'to move house'],
    [1, 'schicken', 'to send'], [1, 'vergessen', 'to forget'], [1, 'anfangen', 'to start'],
    [2, 'geradeaus', 'straight ahead'], [2, 'pünktlich', 'on time'], [2, 'günstig', 'inexpensive'],
    [2, 'jeden Tag', 'every day'], [2, 'bereit', 'ready'], [2, 'krank', 'ill'], [2, 'gesund', 'healthy']
  ].map(([section, de, en]) => ({
    id: 'revision-word:' + section + ':' + D.plain(de), section, front: en, back: de, word: [de, en], tag: ''
  }));
  const wordCards = [...D.week.map(D.workbookCard), ...D.cards.filter(card => card.section < 3 || card.section === 3 && D.wordOf(card)),
    ...additionalWords];
  const caseTags = /^(Personal pronouns|Definite articles|Indefinite and negative articles|Possessive determiners|Adjective endings|Preposition contractions)$/;
  const caseCards = D.cards.filter(card => card.section === 4 && caseTags.test(card.tag) &&
    /^[\p{L}]+(?: \([^)]+\))?$/u.test(card.back)).map(card => ({
      ...card, id: 'revision-form:' + card.id, word: [card.back.split(' ')[0], card.front],
      detail: [card.back.includes('(') ? card.back : '', card.detail].filter(Boolean).join(' · ')
    }));
  const soundCards = D.cards.filter(card => card.section === 3 && card.tag === 'Pronunciation');

  const keyOf = card => {
    const word = D.wordOf(card);
    const target = word && card.section <= 3 ? word[0] : card.front;
    return card.section + '|' + D.plain(target);
  };

  function forDay(course, date, studied) {
    const lesson = daily[course.week]?.[course.day];
    const topics = new Set(lesson?.topics ?? []);
    const theme = themes[course.week] ?? new Set();
    const source = lesson ? 'lesson' : 'general';
    const pairs = D.lessonPairs(course, date);
    const focus = new Set(pairs.slice(0, 18).flatMap(pair => [
      D.plain(pair.focus), ...D.tokens(pair.de).map(D.plain)
    ]));
    for (const card of studied) {
      for (const word of D.tokens(card.example?.de ?? D.wordOf(card)?.[0] ?? card.back)) focus.add(D.plain(word));
    }

    function rank(card) {
      const word = D.wordOf(card)?.[0] ?? '';
      const key = D.plain(word);
      const bareNoun = key.replace(/^(der|die|das) /, '');
      const workbook = card.day !== undefined && course.week === 0;
      const workbookRelevance = workbook && card.day === course.day + 1 ? 65 : workbook && lesson ? 2 : 0;
      const familyBonus = topics.has(D.familyOf(card)) ? 12 : 0;
      const themeBonus = theme.has(key) ? 32 : 0;
      const focusBonus = key && (focus.has(key) || focus.has(bareNoun)) ? 27 : 0;
      return workbookRelevance + familyBonus + themeBonus + focusBonus;
    }

    const sentences = pairs.map(pair => ({
      id: 'revision-sentence:' + D.stable(D.plain(pair.de)), section: 5, front: pair.en, back: pair.de,
      word: [pair.de, pair.en], detail: pair.note
    }));
    const added = [];
    for (const [section, pool] of [wordCards, wordCards, wordCards, wordCards.concat(soundCards), caseCards, sentences].entries()) {
      const exact = studied.filter(card => card.section === section);
      const seen = new Set(exact.map(keyOf));
      const target = cardsPerSection - seen.size;
      if (target <= 0) continue;
      const ordered = pool.filter(card => card.section === section).map(card => ({ card, rank: rank(card), tie: D.stable(date + '|' + keyOf(card)) }));
      if (section !== 5) ordered.sort((a, b) => b.rank - a.rank || a.tie - b.tie);
      let count = 0;
      for (const { card } of ordered) {
        const key = keyOf(card);
        if (seen.has(key)) continue;
        seen.add(key);
        added.push({ ...card, id: source + ':' + card.id, revisionSource: source });
        if (++count === target) break;
      }
    }
    return added;
  }

  globalThis.DDRevisionData = { forDay };
})();
