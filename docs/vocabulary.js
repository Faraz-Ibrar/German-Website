(() => {
  'use strict';
  const entries = window.COMPANION_VOCABULARY.map(e => ({...e}));
  const seen = new Set(entries.map(e => e.german.trim().toLocaleLowerCase('de')));
  function add(german, english, category) {
    const key = german?.trim().toLocaleLowerCase('de');
    if (!key || !english || seen.has(key)) return;
    seen.add(key);
    entries.push({german: german.trim(), english: english.trim(), category});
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
    if (['Days of the week','Months','Seasons'].includes(entry.category) && !entry.topics.includes('Time & calendar')) entry.topics.push('Time & calendar');
    if (entry.category === 'Verbs' && !entry.topics.length) entry.topics.push('Everyday actions');
    if (entry.category === 'Adjectives' && !entry.topics.length) entry.topics.push('Colours & descriptions');
    if (entry.category === 'Small words' && !entry.topics.length) entry.topics.push('Grammar & small words');
    if (!entry.topics.length) entry.topics.push('Other & unassigned');
  }
  window.DD_VOCAB_ENTRIES = entries;
  const categories = ['Days of the week','Months','Seasons','Nouns','Verbs','Adjectives','Small words','Numbers'];
  const search = document.querySelector('#vocab-search');
  const category = document.querySelector('#vocab-category');
  const topic = document.querySelector('#vocab-topic');
  const list = document.querySelector('#vocab-list');
  const status = document.querySelector('#vocab-status');
  const open = new Set();
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  categories.forEach(name => category.add(new Option(name + ' (' + entries.filter(e => e.category === name).length + ')', name)));
  [...Object.keys(topicSets), 'Everyday actions', 'Other & unassigned'].forEach(name => topic.add(new Option(name + ' (' + entries.filter(e => e.topics.includes(name)).length + ')', name)));
  let visible = [];
  function render() {
    const query = search.value.trim().toLocaleLowerCase('de');
    visible = entries.map((entry, index) => ({...entry,index})).filter(e => (category.value === 'All' || e.category === category.value) && (topic.value === 'All' || e.topics.includes(topic.value)) && (e.german + ' ' + e.english).toLocaleLowerCase('de').includes(query));
    document.querySelector('#vocab-count').textContent = visible.length + ' of ' + entries.length + ' words';
    list.innerHTML = categories.map(name => {
      const sortWord = word => name === 'Nouns' ? word.replace(/^(der|die|das)\s+/i, '') : word;
      const group = visible.filter(e => e.category === name).sort((a,b) => a.order != null ? a.order-b.order : name === 'Numbers' ? a.index-b.index : sortWord(a.german).localeCompare(sortWord(b.german),'de'));
      if (!group.length) return '';
      return `<section class="vocab-group"><h2>${esc(name)} <span class="muted small">${group.length}</span></h2><div class="vocab-scroll"><table class="revision-table"><thead><tr><th scope="col">English</th><th scope="col">German</th><th scope="col">Sound</th></tr></thead><tbody>${group.map(e => `<tr><th scope="row">${esc(e.english)}</th><td><div class="revision-disclosure"><button class="btn" type="button" data-eye="${e.index}" aria-expanded="${open.has(e.index)}" aria-label="${open.has(e.index)?'Hide':'Reveal'} German for ${esc(e.english)}">${open.has(e.index)?'Hide':'Show'}</button><span lang="de" ${open.has(e.index)?'':'hidden'}>${esc(e.german)}</span></div></td><td><button class="btn" type="button" data-sound="${e.index}" aria-label="Play German pronunciation for ${esc(e.english)}">🔊</button></td></tr>`).join('')}</tbody></table></div></section>`;
    }).join('') || '<p class="empty">No words match your search.</p>';
  }
  search.addEventListener('input', render); category.addEventListener('change', render); topic.addEventListener('change', render);
  document.querySelector('#vocab-reveal').addEventListener('click', () => { visible.forEach(e => open.add(e.index)); render(); });
  document.querySelector('#vocab-hide').addEventListener('click', () => { visible.forEach(e => open.delete(e.index)); render(); });
  list.addEventListener('click', event => {
    const eye = event.target.closest('[data-eye]');
    if (eye) { const id = Number(eye.dataset.eye); open.has(id) ? open.delete(id) : open.add(id); render(); list.querySelector(`[data-eye="${id}"]`)?.focus(); return; }
    const sound = event.target.closest('[data-sound]');
    if (sound) window.DD_SPEECH.play(entries[Number(sound.dataset.sound)].german, {rate: 0.9, voice: ''}, text => status.textContent = text);
  });
  render();
})();
