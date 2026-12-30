(() => {
  'use strict';
  const entries = window.DD_VOCAB_ENTRIES;
  const forms = window.DD_FORMS;
  const params = new URLSearchParams(location.search);
  let type = params.get('type') === 'adjectives' ? 'adjectives' : 'verbs';

  const topicSelect = document.querySelector('#forms-topic');
  const search = document.querySelector('#forms-search');
  const tableRoot = document.querySelector('#forms-table');
  const count = document.querySelector('#forms-count');
  const status = document.querySelector('#forms-status');
  const back = document.querySelector('#forms-back');
  const tabVerbs = document.querySelector('#tab-verbs');
  const tabAdjectives = document.querySelector('#tab-adjectives');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  window.DD_VOCAB_TOPIC_NAMES.forEach(name => {
    const verbs = entries.filter(e => e.category === 'Verbs' && e.topics.includes(name)).length;
    const adjectives = entries.filter(e => e.category === 'Adjectives' && e.topics.includes(name)).length;
    topicSelect.add(new Option(`${name} (${verbs} verbs · ${adjectives} adjectives)`, name));
  });
  const requestedTopic = params.get('topic');
  if (requestedTopic && [...topicSelect.options].some(o => o.value === requestedTopic)) {
    topicSelect.value = requestedTopic;
  }

  function pool() {
    const category = type === 'verbs' ? 'Verbs' : 'Adjectives';
    const query = search.value.trim().toLocaleLowerCase('de');
    return entries
      .filter(e => e.category === category)
      .filter(e => topicSelect.value === 'All' || e.topics.includes(topicSelect.value))
      .filter(e => !query || (e.german + ' ' + e.english).toLocaleLowerCase('de').includes(query))
      .sort((a, b) => a.german.replace(/^sich\s+/i, '').localeCompare(b.german.replace(/^sich\s+/i, ''), 'de'));
  }

  function soundButton(entry) {
    return `<button class="icon-btn sound-btn" type="button" data-sound="${esc(entry.german)}" aria-label="Play German pronunciation of ${esc(entry.german)}">🔊</button>`;
  }

  /* Column order requested by Faraz: ich, du, Sie (formal), er, sie, es,
     wir, ihr, Sie (plural formal), sie (they). present[] is
     [ich, du, er/sie/es, wir, ihr, sie/Sie], so Sie/sie reuse index 5
     and er/sie/es reuse index 2. */
  const VERB_COLUMNS = [
    ['ich', 0], ['du', 1], ['Sie (formal)', 5], ['er', 2], ['sie', 2],
    ['es', 2], ['wir', 3], ['ihr', 4], ['Sie (plural formal)', 5], ['sie (they)', 5]
  ];

  function verbTable(rows) {
    const head = ['Verb', 'English', ...VERB_COLUMNS.map(([label]) => label), 'Perfekt']
      .map(label => `<th scope="col">${esc(label)}</th>`).join('');
    const body = rows.map(entry => {
      const c = forms.conjugateVerb(entry.german);
      const cells = VERB_COLUMNS.map(([, i]) => `<td lang="de">${esc(c.present[i])}</td>`).join('');
      const note = c.note ? `<span class="revision-note">${esc(c.note)}</span>` : '';
      return `<tr><th scope="row" lang="de"><span class="forms-word">${esc(entry.german)} ${soundButton(entry)}</span>${note}</th>` +
        `<td>${esc(entry.english)}</td>${cells}<td lang="de"><strong>${esc(c.perfekt)}</strong></td></tr>`;
    }).join('');
    return `<div class="vocab-scroll forms-scroll" tabindex="0" aria-label="Verb conjugation table, scroll sideways for more columns"><table class="revision-table forms-table">` +
      `<caption class="sr-only">Verb conjugations in order: ich, du, Sie formal, er, sie, es, wir, ihr, Sie plural formal, sie they, and the Perfekt form. Scroll sideways to see all columns.</caption>` +
      `<thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` +
      `<p class="muted small forms-scroll-hint">Scroll the table sideways to see every person →</p>`;
  }

  function adjectiveTable(rows) {
    const body = rows.map(entry => {
      const f = forms.adjectiveForms(entry.german);
      const note = f.note ? `<span class="revision-note">${esc(f.note)}</span>` : '';
      return `<tr><th scope="row" lang="de"><span class="forms-word">${esc(entry.german)} ${soundButton(entry)}</span>${note}</th>` +
        `<td>${esc(entry.english)}</td><td lang="de">${esc(f.comparative)}</td>` +
        `<td lang="de"><strong>${esc(f.superlative)}</strong></td></tr>`;
    }).join('');
    return `<div class="vocab-scroll forms-scroll" tabindex="0" aria-label="Adjective forms table, scroll sideways for more columns"><table class="revision-table forms-table forms-table-adjectives">` +
      `<caption class="sr-only">Adjective forms: base form, comparative (Komparativ) and superlative (Superlativ)</caption>` +
      `<thead><tr><th scope="col">Adjective</th><th scope="col">English</th>` +
      `<th scope="col">Komparativ</th><th scope="col">Superlativ</th></tr></thead>` +
      `<tbody>${body}</tbody></table></div>`;
  }

  function render() {
    tabVerbs.setAttribute('aria-pressed', String(type === 'verbs'));
    tabAdjectives.setAttribute('aria-pressed', String(type === 'adjectives'));
    document.querySelector('#forms-title').textContent =
      type === 'verbs' ? 'Verb conjugations' : 'Adjective forms';
    const rows = pool();
    const topicLabel = topicSelect.value === 'All' ? 'all topics' : topicSelect.value;
    count.textContent = `${rows.length} ${type} · ${topicLabel}`;
    back.href = topicSelect.value === 'All'
      ? './vocabulary.html'
      : './vocabulary.html?topic=' + encodeURIComponent(topicSelect.value);
    const url = new URL(location.href);
    url.searchParams.set('type', type);
    if (topicSelect.value === 'All') url.searchParams.delete('topic');
    else url.searchParams.set('topic', topicSelect.value);
    history.replaceState(null, '', url);
    tableRoot.innerHTML = rows.length
      ? (type === 'verbs' ? verbTable(rows) : adjectiveTable(rows))
      : '<p class="empty">No words match. Try another topic or search.</p>';
  }

  tabVerbs.addEventListener('click', () => { type = 'verbs'; render(); });
  tabAdjectives.addEventListener('click', () => { type = 'adjectives'; render(); });
  topicSelect.addEventListener('change', render);
  search.addEventListener('input', render);
  tableRoot.addEventListener('click', event => {
    const button = event.target.closest('[data-sound]');
    if (button) window.DD_SPEECH.play(button.dataset.sound, { rate: 0.9, voice: '' },
      text => { status.textContent = text; });
  });
  render();
})();
