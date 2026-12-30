/* Builds the shared vocabulary entry list used by the vocabulary library,
   the verb/adjective forms page and the spaced-repetition review.
   Requires content.js, companion-vocabulary.js, additional-vocabulary.js
   and vocabulary-topics.js to be loaded first. */
(() => {
  'use strict';
  const entries = window.COMPANION_VOCABULARY.map(e => ({ ...e }));
  const seen = new Set(entries.map(e => e.german.trim().toLocaleLowerCase('de')));
  function add(german, english, category) {
    const key = german?.trim().toLocaleLowerCase('de');
    if (!key || !english || seen.has(key)) return;
    seen.add(key);
    entries.push({ german: german.trim(), english: english.trim(), category });
  }
  for (const card of window.DD_CONTENT.cards) {
    if (!card.word || card.section > 2) continue;
    const [german, english] = card.word;
    const category = card.section === 0 ? 'Nouns' : card.section === 1 ? 'Verbs' : /small word|connector|conjunction/i.test(card.tag || '') ? 'Small words' : 'Adjectives';
    add(german, english, category);
  }
  for (const entry of window.ADDITIONAL_VOCABULARY) add(entry.german, entry.english, entry.category);
  const topicSets = Object.fromEntries(Object.entries(window.VOCAB_TOPICS).map(([name, words]) => [name, new Set(words.split(/\s+/).map(w => w.toLocaleLowerCase('de')))]));
  for (const entry of entries) {
    const word = entry.german.replace(/^(der|die|das)\s+/i, '').trim().toLocaleLowerCase('de');
    entry.topics = Object.entries(topicSets).filter(([, terms]) => terms.has(word)).map(([name]) => name);
    if (entry.category === 'Numbers' && !entry.topics.includes('Numbers & quantities')) entry.topics.push('Numbers & quantities');
    if (['Days of the week', 'Months', 'Seasons'].includes(entry.category) && !entry.topics.includes('Time & calendar')) entry.topics.push('Time & calendar');
    if (entry.category === 'Verbs' && !entry.topics.length) entry.topics.push('Everyday actions');
    if (entry.category === 'Adjectives' && !entry.topics.length) entry.topics.push('Colours & descriptions');
    if (entry.category === 'Small words' && !entry.topics.length) entry.topics.push('Grammar & small words');
    if (!entry.topics.length) entry.topics.push('Other & unassigned');
  }
  window.DD_VOCAB_ENTRIES = entries;
  window.DD_VOCAB_TOPIC_NAMES = [...Object.keys(topicSets), 'Everyday actions', 'Other & unassigned'];
})();
