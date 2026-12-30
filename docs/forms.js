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
  const title = document.querySelector('#forms-title');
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

  const SPEAKER_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.4 5.6a9 9 0 0 1 0 12.8"/></svg>';
  const CHEVRON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  function soundButton(entry) {
    return `<button class="forms-sound" type="button" data-sound="${esc(entry.german)}" aria-label="Play German pronunciation of ${esc(entry.german)}">${SPEAKER_SVG}</button>`;
  }

  function badge(irregular) {
    return `<span class="forms-badge ${irregular ? 'is-irregular' : 'is-regular'}">${irregular ? 'Irregular' : 'Regular'}</span>`;
  }

  /* Separable present form "ziehe aus" -> stem + coral prefix, so the
     split reads as one unit without ellipsis dots. */
  function presentHtml(form, prefix) {
    if (prefix && form.endsWith(' ' + prefix)) {
      const stem = form.slice(0, form.length - prefix.length - 1);
      return `${esc(stem)} <strong class="sep-prefix">${esc(prefix)}</strong>`;
    }
    return esc(form);
  }

  function wordCell(entry, irregular, note) {
    return `<span class="forms-word-cell">${soundButton(entry)}<span class="forms-word-copy">` +
      `<span class="forms-word-line"><strong lang="de">${esc(entry.german)}</strong>${badge(irregular)}</span>` +
      `<small class="forms-english">${esc(entry.english)}</small>` +
      (note ? `<span class="revision-note">${esc(note)}</span>` : '') +
      `</span></span>`;
  }

  /* Desktop columns (Faraz's reference): Verb | ich | du | er / sie / es |
     ihr | wir / sie / Sie | Perfekt. present[] is
     [ich, du, er/sie/es, wir, ihr, sie/Sie]; wir and sie/Sie share the
     infinitive form, so index 5 serves the combined column. */
  const VERB_COLUMNS = [
    ['ich', 0], ['du', 1], ['er / sie / es', 2], ['ihr', 4], ['wir / sie / Sie', 5]
  ];
  const VERB_COLSPAN = VERB_COLUMNS.length + 2; // verb + persons + perfekt

  function sectionRow(label, colspan) {
    return `<tr class="forms-section"><th scope="colgroup" colspan="${colspan}"><span class="forms-section-label">${esc(label)}</span></th></tr>`;
  }

  function verbRow(entry) {
    const c = forms.conjugateVerb(entry.german);
    const cells = VERB_COLUMNS
      .map(([, i]) => `<td lang="de">${presentHtml(c.present[i], c.separable)}</td>`).join('');
    return `<tr><th scope="row">${wordCell(entry, c.irregular, c.note)}</th>${cells}` +
      `<td class="forms-perfekt" lang="de"><strong>${esc(c.perfekt)}</strong></td></tr>`;
  }

  function adjectiveRow(entry) {
    const f = forms.adjectiveForms(entry.german);
    return `<tr><th scope="row">${wordCell(entry, f.irregular, f.note)}</th>` +
      `<td lang="de">${esc(f.comparative)}</td>` +
      `<td class="forms-perfekt" lang="de"><strong>${esc(f.superlative)}</strong></td></tr>`;
  }

  function desktopTable(rows) {
    const groups = forms.groupByRegularity(rows, type);
    const noun = type === 'verbs' ? 'verbs' : 'adjectives';
    const head = (type === 'verbs'
      ? ['Verb', ...VERB_COLUMNS.map(([label]) => label), 'Perfekt']
      : ['Adjective', 'Komparativ', 'Superlativ'])
      .map(label => `<th scope="col">${esc(label)}</th>`).join('');
    const colspan = type === 'verbs' ? VERB_COLSPAN : 3;
    const row = type === 'verbs' ? verbRow : adjectiveRow;
    const body =
      (groups.irregular.length
        ? sectionRow(`Irregular ${noun} (${groups.irregular.length})`, colspan) +
          groups.irregular.map(row).join('')
        : '') +
      (groups.regular.length
        ? sectionRow(`Regular ${noun} (${groups.regular.length})`, colspan) +
          groups.regular.map(row).join('')
        : '');
    const caption = type === 'verbs'
      ? 'Verb conjugations, irregular verbs first then regular verbs: ich, du, er sie es, ihr, wir sie Sie, and the Perfekt form.'
      : 'Adjective forms, irregular adjectives first then regular: base form, comparative (Komparativ) and superlative (Superlativ).';
    return `<div class="forms-desktop"><div class="vocab-scroll forms-scroll" tabindex="0" ` +
      `aria-label="${type === 'verbs' ? 'Verb conjugation' : 'Adjective forms'} table, irregular first">` +
      `<table class="revision-table forms-table${type === 'adjectives' ? ' forms-table-adjectives' : ''}">` +
      `<caption class="sr-only">${caption}</caption>` +
      `<thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></div>`;
  }

  /* ---- Mobile cards (<900px): one rounded card per word. The header
     row shows the word and the ich-form (Komparativ for adjectives);
     tapping expands an inner panel with the full grid. ---- */
  function gridCell(label, valueHtml) {
    return `<div class="forms-grid-cell"><span class="forms-grid-label">${esc(label)}</span>` +
      `<span class="forms-grid-form" lang="de">${valueHtml}</span></div>`;
  }

  function verbCard(entry, index, expanded) {
    const c = forms.conjugateVerb(entry.german);
    const panelId = `forms-panel-verbs-${index}`;
    const grid = [
      ['ich', 0], ['wir', 3], ['du', 1], ['ihr', 4],
      ['er/sie/es', 2], ['sie/Sie', 5]
    ].map(([label, i]) => gridCell(label, presentHtml(c.present[i], c.separable))).join('');
    return `<article class="form-card${expanded ? ' is-open' : ''}">` +
      `<div class="form-card-head">${soundButton(entry)}` +
      `<button class="form-card-toggle" type="button" aria-expanded="${expanded}" aria-controls="${panelId}">` +
      `<span class="form-card-word"><strong lang="de">${esc(entry.german)}</strong>` +
      `<small>${esc(entry.english)}</small></span>` +
      `<span class="form-card-preview" lang="de">${presentHtml(c.present[0], c.separable)}</span>` +
      `<span class="form-card-chevron">${CHEVRON_SVG}</span></button></div>` +
      `<div class="form-card-panel" id="${panelId}"><div class="form-card-panel-inner">` +
      `<div class="forms-conj-grid">${grid}</div>` +
      `<p class="form-card-perfekt"><span>Perfekt</span><strong lang="de">${esc(c.perfekt)}</strong></p>` +
      (c.note ? `<p class="revision-note">${esc(c.note)}</p>` : '') +
      `</div></div></article>`;
  }

  function adjectiveCard(entry, index, expanded) {
    const f = forms.adjectiveForms(entry.german);
    const panelId = `forms-panel-adjectives-${index}`;
    const grid = gridCell('Komparativ', esc(f.comparative)) +
      gridCell('Superlativ', `<strong>${esc(f.superlative)}</strong>`);
    return `<article class="form-card${expanded ? ' is-open' : ''}">` +
      `<div class="form-card-head">${soundButton(entry)}` +
      `<button class="form-card-toggle" type="button" aria-expanded="${expanded}" aria-controls="${panelId}">` +
      `<span class="form-card-word"><strong lang="de">${esc(entry.german)}</strong>` +
      `<small>${esc(entry.english)}</small></span>` +
      `<span class="form-card-preview" lang="de">${esc(f.comparative)}</span>` +
      `<span class="form-card-chevron">${CHEVRON_SVG}</span></button></div>` +
      `<div class="form-card-panel" id="${panelId}"><div class="form-card-panel-inner">` +
      `<div class="forms-conj-grid forms-conj-grid-adjectives">${grid}</div>` +
      (f.note ? `<p class="revision-note">${esc(f.note)}</p>` : '') +
      `</div></div></article>`;
  }

  function mobileCards(rows) {
    const groups = forms.groupByRegularity(rows, type);
    const noun = type === 'verbs' ? 'verbs' : 'adjectives';
    const previewLabel = type === 'verbs' ? 'ich' : 'Komparativ';
    const card = type === 'verbs' ? verbCard : adjectiveCard;
    let index = 0;
    const section = (label, list) => list.length
      ? `<div class="forms-mobile-section"><h2>${esc(label)} (${list.length})</h2>` +
        `<span>${esc(previewLabel)}</span></div>` +
        list.map(entry => card(entry, index++, index === 1)).join('')
      : '';
    return `<div class="forms-mobile">` +
      section(`Irregular ${noun}`, groups.irregular) +
      section(`Regular ${noun}`, groups.regular) +
      `</div>`;
  }

  /* ---- Expand dialog --------------------------------------------------
     The live results node (desktop table + mobile cards) is moved into
     the dialog, not cloned, so speech/toggle delegation keeps working
     and the right layout shows at any width. Closing restores it to
     the exact placeholder. Native <dialog>: Esc + focus trap. */
  let expandedResults = null;
  let placeholder = null;

  function openExpand() {
    const results = tableRoot.querySelector('.forms-results');
    if (!results || dialog.open) return;
    placeholder = document.createComment('forms-results-placeholder');
    results.replaceWith(placeholder);
    dialogBody.appendChild(results);
    expandedResults = results;
    const topicLabel = topicSelect.value === 'All' ? 'all topics' : topicSelect.value;
    dialogTitle.textContent =
      `${type === 'verbs' ? 'Verb conjugations' : 'Adjective forms'} · ${topicLabel}`;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    const scroll = results.querySelector('.forms-scroll');
    if (scroll) { scroll.scrollLeft = 0; scroll.scrollTop = 0; }
    dialogBody.scrollTop = 0;
    closeButton.focus();
  }

  function restoreResults() {
    if (expandedResults && placeholder && placeholder.parentNode) {
      placeholder.replaceWith(expandedResults);
    } else if (expandedResults) {
      tableRoot.prepend(expandedResults);
    }
    expandedResults = null;
    placeholder = null;
  }

  function closeExpand() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (dialog.open) dialog.close(); // 'close' event restores the results
    else restoreResults();
  }

  dialog.addEventListener('close', () => {
    restoreResults();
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
        status.textContent = 'Fullscreen is not available here; the expanded view still works.';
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
    const rows = pool();
    const topic = topicSelect.value;
    const groups = forms.groupByRegularity(rows, type);
    title.textContent = topic === 'All'
      ? (type === 'verbs' ? 'Verb conjugations' : 'Adjective forms')
      : topic;
    count.textContent = rows.length
      ? `${rows.length} ${type}, irregular first` +
        (topic === 'All' ? ' · all topics' : '') +
        (search.value.trim() ? ` · matching “${search.value.trim()}”` : '')
      : `0 ${type}${topic === 'All' ? ' · all topics' : ''}`;
    expandButton.disabled = !rows.length;
    back.href = topic === 'All'
      ? './vocabulary.html'
      : './vocabulary.html?topic=' + encodeURIComponent(topic);
    const url = new URL(location.href);
    url.searchParams.set('type', type);
    if (topic === 'All') url.searchParams.delete('topic');
    else url.searchParams.set('topic', topic);
    history.replaceState(null, '', url);
    tableRoot.innerHTML = rows.length
      ? `<div class="forms-results">${desktopTable(rows)}${mobileCards(rows)}</div>`
      : '<p class="empty">No words match. Try another topic or search.</p>';
  }

  tabVerbs.addEventListener('click', () => { type = 'verbs'; render(); });
  tabAdjectives.addEventListener('click', () => { type = 'adjectives'; render(); });
  topicSelect.addEventListener('change', render);
  search.addEventListener('input', render);
  /* Delegated at document level so speech and card toggles work both
     inline and inside the expanded dialog (moved node). */
  document.addEventListener('click', event => {
    const sound = event.target.closest('[data-sound]');
    if (sound && (tableRoot.contains(sound) || dialog.contains(sound))) {
      window.DD_SPEECH.play(sound.dataset.sound, { rate: 0.9, voice: '' },
        text => { status.textContent = text; });
      return;
    }
    const toggle = event.target.closest('.form-card-toggle');
    if (toggle && (tableRoot.contains(toggle) || dialog.contains(toggle))) {
      const card = toggle.closest('.form-card');
      const open = card.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    }
  });
  render();
})();
