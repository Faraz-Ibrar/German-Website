(() => {
  'use strict';
  const entries = window.DD_VOCAB_ENTRIES;
  const categories = ['Days of the week','Months','Seasons','Nouns','Verbs','Adjectives','Small words','Numbers'];
  const search = document.querySelector('#vocab-search');
  const category = document.querySelector('#vocab-category');
  const topic = document.querySelector('#vocab-topic');
  const list = document.querySelector('#vocab-list');
  const status = document.querySelector('#vocab-status');
  const open = new Set();
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  categories.forEach(name => category.add(new Option(name + ' (' + entries.filter(e => e.category === name).length + ')', name)));
  window.DD_VOCAB_TOPIC_NAMES.forEach(name => topic.add(new Option(name + ' (' + entries.filter(e => e.topics.includes(name)).length + ')', name)));
  const requestedTopic = new URLSearchParams(location.search).get('topic');
  if (requestedTopic && [...topic.options].some(o => o.value === requestedTopic)) topic.value = requestedTopic;
  const formsLinks = document.querySelector('#forms-links');
  function updateFormsLinks() {
    if (!formsLinks) return;
    const selected = topic.value;
    const suffix = selected === 'All' ? '' : '&topic=' + encodeURIComponent(selected);
    const label = selected === 'All' ? 'all topics' : selected;
    formsLinks.innerHTML =
      `<a class="btn" href="./forms.html?type=verbs${suffix}">Verb conjugations · ${esc(label)}</a>` +
      `<a class="btn" href="./forms.html?type=adjectives${suffix}">Adjective forms · ${esc(label)}</a>` +
      `<a class="btn" href="./review.html">Spaced repetition review</a>`;
  }
  let visible = [];
  function render() {
    const query = search.value.trim().toLocaleLowerCase('de');
    visible = entries.map((entry, index) => ({...entry,index})).filter(e => (category.value === 'All' || e.category === category.value) && (topic.value === 'All' || e.topics.includes(topic.value)) && (e.german + ' ' + e.english).toLocaleLowerCase('de').includes(query));
    document.querySelector('#vocab-count').textContent = visible.length + ' of ' + entries.length + ' words';
    updateFormsLinks();
    list.innerHTML = categories.map(name => {
      const sortWord = word => name === 'Nouns' ? word.replace(/^(der|die|das)\s+/i, '') : word;
      const group = visible.filter(e => e.category === name).sort((a,b) => a.order != null ? a.order-b.order : name === 'Numbers' ? a.index-b.index : sortWord(a.german).localeCompare(sortWord(b.german),'de'));
      if (!group.length) return '';
      const suffix = topic.value === 'All' ? '' : '&topic=' + encodeURIComponent(topic.value);
      const formsButton = name === 'Verbs'
        ? `<a class="btn primary vocab-forms-btn" href="./forms.html?type=verbs${suffix}">View conjugations</a>`
        : name === 'Adjectives'
          ? `<a class="btn primary vocab-forms-btn" href="./forms.html?type=adjectives${suffix}">View adjective forms</a>`
          : '';
      return `<section class="vocab-group"><div class="vocab-group-head"><h2>${esc(name)} <span class="muted small">${group.length}</span></h2>${formsButton}</div><div class="vocab-scroll"><table class="revision-table"><thead><tr><th scope="col">English</th><th scope="col">German</th><th scope="col">Sound</th><th scope="col">Lists</th></tr></thead><tbody>${group.map(e => `<tr><th scope="row">${esc(e.english)}</th><td><div class="revision-disclosure"><button class="btn" type="button" data-eye="${e.index}" aria-expanded="${open.has(e.index)}" aria-label="${open.has(e.index)?'Hide':'Reveal'} German for ${esc(e.english)}">${open.has(e.index)?'Hide':'Show'}</button><span lang="de" ${open.has(e.index)?'':'hidden'}>${esc(e.german)}</span></div></td><td><button class="btn" type="button" data-sound="${e.index}" aria-label="Play German pronunciation for ${esc(e.english)}">🔊</button></td><td>${window.DD_DIFFICULT.starHtml(e)}${window.DD_LISTS.buttonHtml(e)}</td></tr>`).join('')}</tbody></table></div></section>`;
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
