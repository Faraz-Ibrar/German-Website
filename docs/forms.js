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
  const expandButton = document.querySelector('#forms-expand');
  const dialog = document.querySelector('#forms-expand-dialog');
  const dialogBody = document.querySelector('#forms-expand-body');
  const dialogTitle = document.querySelector('#forms-expand-title');
  const closeButton = document.querySelector('#forms-expand-close');
  const fullscreenButton = document.querySelector('#forms-fullscreen');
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

  function badge(irregular) {
    return `<span class="forms-badge ${irregular ? 'is-irregular' : 'is-regular'}">${irregular ? 'Irregular' : 'Regular'}</span>`;
  }

  function sectionRow(label, colspan) {
    return `<tr class="forms-section"><th scope="colgroup" colspan="${colspan}"><span class="forms-section-label">${esc(label)}</span></th></tr>`;
  }

  /* Separable present form "hole ab" -> hole + highlighted prefix, so the
     split reads as one unit without ellipsis dots. */
  function presentCell(form, prefix) {
    if (prefix && form.endsWith(' ' + prefix)) {
      const stem = form.slice(0, form.length - prefix.length - 1);
      return `<td lang="de">${esc(stem)} <strong class="sep-prefix">${esc(prefix)}</strong></td>`;
    }
    return `<td lang="de">${esc(form)}</td>`;
  }

  /* Column order requested by Faraz: ich, du, Sie (formal), er, sie, es,
     wir, ihr, Sie (plural formal), sie (they). present[] is
     [ich, du, er/sie/es, wir, ihr, sie/Sie], so Sie/sie reuse index 5
     and er/sie/es reuse index 2. */
  const VERB_COLUMNS = [
    ['ich', 0], ['du', 1], ['Sie (formal)', 5], ['er', 2], ['sie', 2],
    ['es', 2], ['wir', 3], ['ihr', 4], ['Sie (plural formal)', 5], ['sie (they)', 5]
  ];
  const VERB_COLSPAN = VERB_COLUMNS.length + 3; // verb + english + persons + perfekt

  function verbRow(entry) {
    const c = forms.conjugateVerb(entry.german);
    const cells = VERB_COLUMNS.map(([, i]) => presentCell(c.present[i], c.separable)).join('');
    const note = c.note ? `<span class="revision-note">${esc(c.note)}</span>` : '';
    return `<tr><th scope="row" lang="de"><span class="forms-word">${esc(entry.german)} ${soundButton(entry)}</span>${badge(c.irregular)}${note}</th>` +
      `<td class="forms-english">${esc(entry.english)}</td>${cells}<td lang="de"><strong>${esc(c.perfekt)}</strong></td></tr>`;
  }

  function verbTable(rows) {
    const head = ['Verb', 'English', ...VERB_COLUMNS.map(([label]) => label), 'Perfekt']
      .map(label => `<th scope="col">${esc(label)}</th>`).join('');
    const groups = forms.groupByRegularity(rows, 'verbs');
    const body =
      (groups.irregular.length
        ? sectionRow(`Irregular verbs (${groups.irregular.length})`, VERB_COLSPAN) +
          groups.irregular.map(verbRow).join('')
        : '') +
      (groups.regular.length
        ? sectionRow(`Regular verbs (${groups.regular.length})`, VERB_COLSPAN) +
          groups.regular.map(verbRow).join('')
        : '');
    return `<div class="vocab-scroll forms-scroll" tabindex="0" aria-label="Verb conjugation table, irregular verbs first, scroll sideways for more columns"><table class="revision-table forms-table">` +
      `<caption class="sr-only">Verb conjugations, irregular verbs first then regular verbs, in order: ich, du, Sie formal, er, sie, es, wir, ihr, Sie plural formal, sie they, and the Perfekt form. Scroll sideways to see all columns, or use Expand table.</caption>` +
      `<thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` +
      `<p class="muted small forms-scroll-hint">Irregular verbs first, then regular. Scroll sideways, or tap <strong>Expand table</strong> for the full-screen view →</p>`;
  }

  function adjectiveRow(entry) {
    const f = forms.adjectiveForms(entry.german);
    const note = f.note ? `<span class="revision-note">${esc(f.note)}</span>` : '';
    return `<tr><th scope="row" lang="de"><span class="forms-word">${esc(entry.german)} ${soundButton(entry)}</span>${badge(f.irregular)}${note}</th>` +
      `<td class="forms-english">${esc(entry.english)}</td><td lang="de">${esc(f.comparative)}</td>` +
      `<td lang="de"><strong>${esc(f.superlative)}</strong></td></tr>`;
  }

  function adjectiveTable(rows) {
    const groups = forms.groupByRegularity(rows, 'adjectives');
    const body =
      (groups.irregular.length
        ? sectionRow(`Irregular adjectives (${groups.irregular.length})`, 4) +
          groups.irregular.map(adjectiveRow).join('')
        : '') +
      (groups.regular.length
        ? sectionRow(`Regular adjectives (${groups.regular.length})`, 4) +
          groups.regular.map(adjectiveRow).join('')
        : '');
    return `<div class="vocab-scroll forms-scroll" tabindex="0" aria-label="Adjective forms table, irregular adjectives first, scroll sideways for more columns"><table class="revision-table forms-table forms-table-adjectives">` +
      `<caption class="sr-only">Adjective forms, irregular adjectives first then regular: base form, comparative (Komparativ) and superlative (Superlativ)</caption>` +
      `<thead><tr><th scope="col">Adjective</th><th scope="col">English</th>` +
      `<th scope="col">Komparativ</th><th scope="col">Superlativ</th></tr></thead>` +
      `<tbody>${body}</tbody></table></div>` +
      `<p class="muted small forms-scroll-hint">Irregular adjectives first, then regular. Tap <strong>Expand table</strong> for the full-screen view →</p>`;
  }

  /* ---- Expand / full-screen table ------------------------------------
     The live .forms-scroll node is moved into the dialog (not cloned), so
     there are no duplicate IDs and the speech buttons keep working via
     the document-level delegation below. Closing moves it back to the
     exact placeholder it came from. Native <dialog> gives Esc-to-close
     and focus trapping; backdrop click is handled manually. */
  let expandedScroll = null;
  let placeholder = null;

  function openExpand() {
    const scroll = tableRoot.querySelector('.forms-scroll');
    if (!scroll || dialog.open) return;
    placeholder = document.createComment('forms-table-placeholder');
    scroll.replaceWith(placeholder);
    dialogBody.appendChild(scroll);
    expandedScroll = scroll;
    const topicLabel = topicSelect.value === 'All' ? 'all topics' : topicSelect.value;
    dialogTitle.textContent =
      `${type === 'verbs' ? 'Verb conjugations' : 'Adjective forms'} · ${topicLabel}`;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    scroll.scrollLeft = 0;
    scroll.scrollTop = 0;
    closeButton.focus();
  }

  function restoreTable() {
    if (expandedScroll && placeholder && placeholder.parentNode) {
      placeholder.replaceWith(expandedScroll);
    } else if (expandedScroll) {
      tableRoot.prepend(expandedScroll);
    }
    expandedScroll = null;
    placeholder = null;
  }

  function closeExpand() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (dialog.open) dialog.close(); // 'close' event restores the table
    else restoreTable();
  }

  dialog.addEventListener('close', () => {
    restoreTable();
    expandButton.focus();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeExpand(); // backdrop click
  });
  expandButton.addEventListener('click', openExpand);
  closeButton.addEventListener('click', closeExpand);
  fullscreenButton.addEventListener('click', () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (dialog.requestFullscreen) {
      dialog.requestFullscreen().catch(() => {
        status.textContent = 'Fullscreen is not available here; the expanded table still works.';
      });
    }
  });
  document.addEventListener('fullscreenchange', () => {
    fullscreenButton.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
  });

  function render() {
    if (dialog.open) closeExpand();
    tabVerbs.setAttribute('aria-pressed', String(type === 'verbs'));
    tabAdjectives.setAttribute('aria-pressed', String(type === 'adjectives'));
    document.querySelector('#forms-title').textContent =
      type === 'verbs' ? 'Verb conjugations' : 'Adjective forms';
    const rows = pool();
    const topicLabel = topicSelect.value === 'All' ? 'all topics' : topicSelect.value;
    const groups = forms.groupByRegularity(rows, type);
    count.textContent = rows.length
      ? `${rows.length} ${type} · ${topicLabel} · ${groups.irregular.length} irregular first, then ${groups.regular.length} regular`
      : `0 ${type} · ${topicLabel}`;
    expandButton.disabled = !rows.length;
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
  /* Delegated at document level so speech works both inline and inside
     the expanded dialog (where the table node has been moved). */
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-sound]');
    if (button && (tableRoot.contains(button) || dialog.contains(button))) {
      window.DD_SPEECH.play(button.dataset.sound, { rate: 0.9, voice: '' },
        text => { status.textContent = text; });
    }
  });
  render();
})();
