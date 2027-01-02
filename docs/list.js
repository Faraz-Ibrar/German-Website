/* Single list page (list.html?id=...): Vocabulary-style grouped
 * tables, Show/Hide, sound + Perfekt, FSRS stats, search/filters,
 * weakest-first practice, clear, rename/colour, delete (custom). */
(() => {
  'use strict';
  const entries = window.DD_VOCAB_ENTRIES, srs = window.DD_SRS;
  const core = window.DD_LISTS_CORE, L = window.DD_LISTS;
  const id = new URLSearchParams(location.search).get('id') || 'difficult';
  const categories = ['Days of the week','Months','Seasons','Nouns','Verbs','Adjectives','Small words','Numbers'];
  const open = new Set(); let visibleKeys = [];
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let state = {};
  try { const p = JSON.parse(localStorage.getItem('deutsch-daily-srs-v1') || '{}');
    if (p && typeof p === 'object') state = p; } catch { /* fresh */ }
  const SPEAKER = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 9c1.2 1.6 1.2 4.4 0 6M18.5 6.5c2.4 3.2 2.4 7.8 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const listMeta = () => L.visibleLists().find(l => l.id === id) || null;
  function articleHtml(text) {
    const m = String(text ?? '').match(/^(der|die|das)\s+(.+)$/i);
    return m ? `<span class="article article-${m[1].toLowerCase()}">${esc(m[1])}</span> ${esc(m[2])}` : esc(text);
  }
  function perfektFor(entry) {
    if (entry.category !== 'Verbs' || !window.DD_FORMS) return null;
    const p = window.DD_FORMS.conjugateVerb(entry.german).perfekt;
    return p && p !== '—' ? p : null;
  }
  function dueText(card) {
    if (!card || !card.last) return 'New — not reviewed yet';
    const d = Math.round((srs.dayStart(card.due) - srs.dayStart()) / srs.DAY);
    return d <= 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : `Due in ${d} days`;
  }
  function statsHtml(entry) {
    const card = state[srs.keyFor(entry)];
    if (!card || !card.fsrs) return esc(dueText(card)) + ' · FSRS starts after your first grade';
    const recall = srs.fsrsRetrievability(card);
    return `Stability <strong>${card.fsrs.stability.toFixed(1)}d</strong> · Difficulty <strong>${card.fsrs.difficulty.toFixed(1)}/10</strong> · Recall now <strong>${Math.round((recall ?? 0) * 100)}%</strong> · ${esc(dueText(card))}`;
  }
  function listEntries() {
    const map = L.memberMap(id);
    const active = new Set(Object.keys(map).filter(k => core.isActive(map[k])));
    return entries.filter(e => active.has(srs.keyFor(e)))
      .map(entry => ({ entry, addedAt: map[srs.keyFor(entry)].addedAt || 0 }));
  }
  function populateFilters(all) {
    const keep = (select, values, label) => {
      const cur = select.value; select.innerHTML = '';
      select.add(new Option(label, 'All'));
      values.forEach(([n, c]) => select.add(new Option(`${n} (${c})`, n)));
      select.value = [...select.options].some(o => o.value === cur) ? cur : 'All';
    };
    keep($('#list-category'), categories.map(n => [n, all.filter(x => x.entry.category === n).length]).filter(([, n]) => n), 'All word types');
    keep($('#list-topic'), (window.DD_VOCAB_TOPIC_NAMES || []).map(n => [n, all.filter(x => x.entry.topics.includes(n)).length]).filter(([, n]) => n), 'All topics');
  }
  function rowHtml({ entry }) {
    const key = srs.keyFor(entry), perfekt = perfektFor(entry), revealed = open.has(key);
    return `<tr><th scope="row">${esc(entry.english)}
      <span class="revision-note">${esc(srs.primaryTopic(entry))}</span>
      <span class="revision-note difficult-stats-line">${statsHtml(entry)}</span></th>
      <td><div class="revision-disclosure">
        <button class="btn" type="button" data-eye="${esc(key)}" aria-expanded="${revealed}">${revealed ? 'Hide' : 'Show'}</button>
        <span lang="de" translate="no" ${revealed ? '' : 'hidden'}>${articleHtml(entry.german)}</span></div>
        ${perfekt && revealed ? `<span class="revision-note difficult-perfekt" lang="de" translate="no">Perfekt: ${esc(perfekt)}</span>` : ''}</td>
      <td><div class="difficult-sound">
        <button class="btn" type="button" data-listen="${esc(entry.german)}" aria-label="Play German pronunciation for ${esc(entry.english)}">🔊</button>
        ${perfekt ? `<button class="btn difficult-perfekt-listen" type="button" data-listen="${esc(perfekt)}">${SPEAKER} Perfekt</button>` : ''}
      </div></td>
      <td><div class="difficult-cell">${window.DD_DIFFICULT.starHtml(entry)}${L.buttonHtml(entry)}
        <button class="btn difficult-remove" type="button" data-remove="${esc(key)}" data-german="${esc(entry.german)}">Remove</button>
      </div></td></tr>`;
  }
  function render() {
    const meta = listMeta();
    if (!meta) { $('#list-words').innerHTML = '<p class="empty">This list does not exist (it may have been deleted). <a href="./lists.html">See all lists</a>.</p>'; return; }
    document.title = `${meta.name} list | Deutsch Daily`;
    $('#list-name').textContent = (id === 'difficult' ? '★ ' : '') + meta.name;
    $('#list-dot').style.background = meta.color;
    $('#list-practice').href = `./session.html?source=list&id=${encodeURIComponent(id)}`;
    $('#list-practice').textContent = `Practice ${meta.name}`;
    $('#list-delete').hidden = meta.preset;
    const all = listEntries(); populateFilters(all);
    const q = $('#list-search').value.trim().toLocaleLowerCase('de');
    let rows = all.filter(({ entry }) =>
      ($('#list-category').value === 'All' || entry.category === $('#list-category').value) &&
      ($('#list-topic').value === 'All' || entry.topics.includes($('#list-topic').value)) &&
      (!q || (entry.german + ' ' + entry.english).toLocaleLowerCase('de').includes(q)));
    const sort = $('#list-sort').value;
    if (sort === 'recent') rows.sort((a, b) => b.addedAt - a.addedAt);
    else if (sort === 'az') rows.sort((a, b) => a.entry.german.localeCompare(b.entry.german, 'de'));
    else rows.sort((a, b) => (srs.fsrsRetrievability(state[srs.keyFor(a.entry)]) ?? 0) -
      (srs.fsrsRetrievability(state[srs.keyFor(b.entry)]) ?? 0));
    visibleKeys = rows.map(x => srs.keyFor(x.entry));
    $('#list-count').textContent = all.length ? `${rows.length} of ${all.length} words in ${meta.name}` : '';
    $('#list-practice').classList.toggle('is-disabled', !all.length);
    $('#list-clear').disabled = !all.length;
    $('#list-reveal').disabled = !rows.length; $('#list-hide').disabled = !rows.length;
    if (!all.length) {
      $('#list-words').innerHTML = `<div class="difficult-empty"><p class="difficult-empty-star" aria-hidden="true">☰</p>
        <h2>No words in ${esc(meta.name)} yet</h2>
        <p class="muted">Tap the ☰ list button next to any word — in <a href="./vocabulary.html">Vocabulary</a>,
        the <a href="./forms.html?type=verbs">verb tables</a>, or during a review — and choose “${esc(meta.name)}”.</p></div>`;
      return;
    }
    if (!rows.length) { $('#list-words').innerHTML = '<p class="empty">No words match your search or filters.</p>'; return; }
    $('#list-words').innerHTML = categories.map(name => {
      const group = rows.filter(x => x.entry.category === name);
      if (!group.length) return '';
      const formsBtn = name === 'Verbs' ? '<a class="btn primary vocab-forms-btn" href="./forms.html?type=verbs">View conjugations</a>'
        : name === 'Adjectives' ? '<a class="btn primary vocab-forms-btn" href="./forms.html?type=adjectives">View adjective forms</a>' : '';
      return `<section class="vocab-group"><div class="vocab-group-head"><h2>${esc(name)} <span class="muted small">${group.length}</span></h2>${formsBtn}</div>` +
        `<div class="vocab-scroll"><table class="revision-table difficult-table"><thead><tr><th scope="col">English</th><th scope="col">German</th><th scope="col">Sound</th><th scope="col">Lists</th></tr></thead><tbody>${group.map(rowHtml).join('')}</tbody></table></div></section>`;
    }).join('');
  }
  ['#list-search'].forEach(s => $(s).addEventListener('input', render));
  ['#list-category', '#list-topic', '#list-sort'].forEach(s => $(s).addEventListener('change', render));
  $('#list-reveal').addEventListener('click', () => { visibleKeys.forEach(k => open.add(k)); render(); });
  $('#list-hide').addEventListener('click', () => { visibleKeys.forEach(k => open.delete(k)); render(); });
  $('#list-practice').addEventListener('click', e => { if (!listEntries().length) e.preventDefault(); });
  $('#list-clear').addEventListener('click', () => {
    const meta = listMeta(), n = listEntries().length; if (!n || !meta) return;
    if (!confirm(`Remove all ${n} words from “${meta.name}”? Progress and other lists stay exactly as they are.`)) return;
    if (id === 'difficult') window.DD_DIFFICULT.save(window.DD_DIFFICULT_CORE.clearAll(window.DD_DIFFICULT.load()));
    else L.save(core.clearList(L.load(), id));
    $('#list-status').textContent = `${meta.name} cleared. Review progress was not touched.`;
    render();
  });
  /* Rename / colour */
  let editColor = null;
  function renderEditColors() {
    $('#list-edit-colors').innerHTML = core.COLORS.map(c =>
      `<button type="button" class="lists-color${c === editColor ? ' is-chosen' : ''}" data-color="${c}" style="background:${c}" aria-label="Colour ${c}" aria-pressed="${c === editColor}"></button>`).join('');
  }
  $('#list-edit-colors').addEventListener('click', e => {
    const b = e.target.closest('[data-color]'); if (b) { editColor = b.dataset.color; renderEditColors(); }
  });
  $('#list-rename').addEventListener('click', () => {
    const meta = listMeta(); if (!meta) return;
    $('#list-edit-name').value = meta.name; editColor = meta.color; renderEditColors();
    $('#list-edit').hidden = !$('#list-edit').hidden;
  });
  $('#list-edit').addEventListener('submit', e => {
    e.preventDefault();
    L.save(core.renameList(L.load(), id, $('#list-edit-name').value, editColor));
    $('#list-edit').hidden = true; render();
  });
  $('#list-delete').addEventListener('click', () => {
    const meta = listMeta(); if (!meta || meta.preset) return;
    if (!confirm(`Delete the list “${meta.name}”? The words and their progress are NOT deleted.`)) return;
    L.save(core.deleteList(L.load(), id));
    location.href = './lists.html';
  });
  $('#list-words').addEventListener('click', e => {
    const eye = e.target.closest('[data-eye]');
    if (eye) { const k = eye.dataset.eye; open.has(k) ? open.delete(k) : open.add(k); render();
      document.querySelector(`[data-eye="${CSS.escape(k)}"]`)?.focus(); return; }
    const listen = e.target.closest('[data-listen]');
    if (listen) { window.DD_SPEECH.play(listen.dataset.listen, { rate: 0.9, voice: '' },
      t => { $('#list-status').textContent = t; }); return; }
    const remove = e.target.closest('[data-remove]');
    if (remove) { L.setMembership(id, remove.dataset.remove, false);
      $('#list-status').textContent = `${remove.dataset.german} removed from this list. Its progress stays.`; render(); }
  });
  document.addEventListener('dd-lists-changed', render);
  document.addEventListener('dd-difficult-changed', render);
  render();
  window.DD_LISTS_SYNC && window.DD_LISTS_SYNC.start();
})();
