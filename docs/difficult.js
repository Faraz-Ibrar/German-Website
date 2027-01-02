/* Central difficult-words page (difficult.html): every starred word,
 * FSRS memory stats, listen + Perfekt listen, remove, search/sort,
 * practice-only-these, clear all. Syncs through the same Cloudflare
 * Worker payload as review progress (difficult map with tombstones). */
(() => {
  'use strict';
  const entries = window.DD_VOCAB_ENTRIES;
  const srs = window.DD_SRS;
  const core = window.DD_DIFFICULT_CORE;
  const list = document.querySelector('#difficult-list');
  const search = document.querySelector('#difficult-search');
  const category = document.querySelector('#difficult-category');
  const topic = document.querySelector('#difficult-topic');
  const sort = document.querySelector('#difficult-sort');
  const revealButton = document.querySelector('#difficult-reveal');
  const hideButton = document.querySelector('#difficult-hide');
  /* Same word-type groups, in the same order, as vocabulary.js. */
  const categories = ['Days of the week','Months','Seasons','Nouns','Verbs','Adjectives','Small words','Numbers'];
  const open = new Set();   // SRS keys whose German is revealed
  let visibleKeys = [];
  const count = document.querySelector('#difficult-count');
  const status = document.querySelector('#difficult-status');
  const practice = document.querySelector('#difficult-practice');
  const clearButton = document.querySelector('#difficult-clear');
  const STATE_KEY = 'deutsch-daily-srs-v1';
  const SELECTION_KEY = 'deutsch-daily-srs-selection-v1';
  const CLOUD_KEY = 'deutsch-daily-cloud-sync-v1';
  const esc = value => String(value ?? '').replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let state = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
    if (parsed && typeof parsed === 'object') state = parsed;
  } catch { /* start fresh */ }

  const SPEAKER = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 9c1.2 1.6 1.2 4.4 0 6M18.5 6.5c2.4 3.2 2.4 7.8 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

  function articleHtml(text) {
    const match = String(text ?? '').match(/^(der|die|das)\s+(.+)$/i);
    if (!match) return esc(text);
    return `<span class="article article-${match[1].toLowerCase()}">${esc(match[1])}</span> ${esc(match[2])}`;
  }

  function perfektFor(entry) {
    if (entry.category !== 'Verbs' || !window.DD_FORMS) return null;
    const perfekt = window.DD_FORMS.conjugateVerb(entry.german).perfekt;
    return perfekt && perfekt !== '—' ? perfekt : null;
  }

  function dueText(card) {
    if (!card || !card.last) return 'New — not reviewed yet';
    const days = Math.round((srs.dayStart(card.due) - srs.dayStart()) / srs.DAY);
    if (days <= 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    return `Due in ${days} days`;
  }

  function statsHtml(entry) {
    const card = state[srs.keyFor(entry)];
    const recall = srs.fsrsRetrievability(card);
    if (!card || !card.fsrs) {
      return esc(dueText(card)) + ' · FSRS starts after your first grade';
    }
    return `Stability <strong>${card.fsrs.stability.toFixed(1)}d</strong> · ` +
      `Difficulty <strong>${card.fsrs.difficulty.toFixed(1)}/10</strong> · ` +
      `Recall now <strong>${Math.round((recall ?? 0) * 100)}%</strong> · ${esc(dueText(card))}`;
  }

  function difficultEntries() {
    const map = window.DD_DIFFICULT.load();
    const active = new Set(core.activeKeys(map));
    return entries
      .filter(entry => active.has(srs.keyFor(entry)))
      .map(entry => ({ entry, addedAt: map[srs.keyFor(entry)].addedAt || 0 }));
  }

  /* Word-type / topic filters like Vocabulary, but the counts are
     difficult words only, and only groups/topics present are listed. */
  function populateFilters(all) {
    const keep = (select, values, allLabel) => {
      const current = select.value;
      select.innerHTML = '';
      select.add(new Option(allLabel, 'All'));
      values.forEach(([name, n]) => select.add(new Option(`${name} (${n})`, name)));
      select.value = [...select.options].some(o => o.value === current) ? current : 'All';
    };
    keep(category, categories
      .map(name => [name, all.filter(({ entry }) => entry.category === name).length])
      .filter(([, n]) => n > 0), 'All word types');
    keep(topic, (window.DD_VOCAB_TOPIC_NAMES || [])
      .map(name => [name, all.filter(({ entry }) => entry.topics.includes(name)).length])
      .filter(([, n]) => n > 0), 'All topics');
  }

  function rowHtml({ entry }) {
    const key = srs.keyFor(entry);
    const perfekt = perfektFor(entry);
    const revealed = open.has(key);
    return `<tr>
      <th scope="row">${esc(entry.english)}
        <span class="revision-note">${esc(srs.primaryTopic(entry))}</span>
        <span class="revision-note difficult-stats-line">${statsHtml(entry)}</span></th>
      <td><div class="revision-disclosure">
        <button class="btn" type="button" data-eye="${esc(key)}" aria-expanded="${revealed}" aria-label="${revealed ? 'Hide' : 'Reveal'} German for ${esc(entry.english)}">${revealed ? 'Hide' : 'Show'}</button>
        <span lang="de" translate="no" ${revealed ? '' : 'hidden'}>${articleHtml(entry.german)}</span></div>
        ${perfekt && revealed ? `<span class="revision-note difficult-perfekt" lang="de" translate="no">Perfekt: ${esc(perfekt)}</span>` : ''}</td>
      <td><div class="difficult-sound">
        <button class="btn" type="button" data-listen="${esc(entry.german)}" aria-label="Play German pronunciation for ${esc(entry.english)}">🔊</button>
        ${perfekt ? `<button class="btn difficult-perfekt-listen" type="button" data-listen="${esc(perfekt)}" aria-label="Listen to Perfekt form ${esc(perfekt)}">${SPEAKER} Perfekt</button>` : ''}
      </div></td>
      <td><div class="difficult-cell">
        ${window.DD_DIFFICULT.starHtml(entry)}${window.DD_LISTS.buttonHtml(entry)}
        <button class="btn difficult-remove" type="button" data-remove="${esc(key)}" data-german="${esc(entry.german)}">Remove</button>
      </div></td>
    </tr>`;
  }

  function render() {
    const all = difficultEntries();
    populateFilters(all);
    const query = search.value.trim().toLocaleLowerCase('de');
    let rows = all.filter(({ entry }) =>
      (category.value === 'All' || entry.category === category.value) &&
      (topic.value === 'All' || entry.topics.includes(topic.value)) &&
      (!query || (entry.german + ' ' + entry.english).toLocaleLowerCase('de').includes(query)));
    /* Sort applies inside each word-type group, so the page keeps the
       Vocabulary grouping while weakest/recent/A–Z still order rows. */
    if (sort.value === 'recent') rows.sort((a, b) => b.addedAt - a.addedAt);
    else if (sort.value === 'az') {
      rows.sort((a, b) => a.entry.german.localeCompare(b.entry.german, 'de'));
    } else {
      rows.sort((a, b) =>
        (srs.fsrsRetrievability(state[srs.keyFor(a.entry)]) ?? 0) -
        (srs.fsrsRetrievability(state[srs.keyFor(b.entry)]) ?? 0));
    }
    visibleKeys = rows.map(({ entry }) => srs.keyFor(entry));
    count.textContent = all.length
      ? `${rows.length} of ${all.length} difficult ${all.length === 1 ? 'word' : 'words'}`
      : '';
    practice.classList.toggle('is-disabled', !all.length);
    practice.setAttribute('aria-disabled', String(!all.length));
    clearButton.disabled = !all.length;
    revealButton.disabled = !rows.length;
    hideButton.disabled = !rows.length;
    if (!all.length) {
      list.innerHTML = `<div class="difficult-empty">
        <p class="difficult-empty-star" aria-hidden="true">☆</p>
        <h2>No difficult words yet</h2>
        <p class="muted">Tap the star ☆ next to any word — in <a href="./vocabulary.html">Vocabulary</a>,
        in the <a href="./forms.html?type=verbs">verb tables</a>, or at the top of a review card —
        and it will collect here so you can practise only your hard words.</p>
      </div>`;
      return;
    }
    if (!rows.length) {
      list.innerHTML = '<p class="empty">No difficult words match your search or filters.</p>';
      return;
    }
    list.innerHTML = categories.map(name => {
      const group = rows.filter(({ entry }) => entry.category === name);
      if (!group.length) return '';
      const formsButton = name === 'Verbs'
        ? '<a class="btn primary vocab-forms-btn" href="./forms.html?type=verbs">View conjugations</a>'
        : name === 'Adjectives'
          ? '<a class="btn primary vocab-forms-btn" href="./forms.html?type=adjectives">View adjective forms</a>'
          : '';
      return `<section class="vocab-group"><div class="vocab-group-head"><h2>${esc(name)} <span class="muted small">${group.length}</span></h2>${formsButton}</div>` +
        `<div class="vocab-scroll"><table class="revision-table difficult-table"><thead><tr>` +
        '<th scope="col">English</th><th scope="col">German</th><th scope="col">Sound</th><th scope="col">Difficult</th>' +
        `</tr></thead><tbody>${group.map(rowHtml).join('')}</tbody></table></div></section>`;
    }).join('');
  }

  search.addEventListener('input', render);
  category.addEventListener('change', render);
  topic.addEventListener('change', render);
  sort.addEventListener('change', render);
  revealButton.addEventListener('click', () => { visibleKeys.forEach(k => open.add(k)); render(); });
  hideButton.addEventListener('click', () => { visibleKeys.forEach(k => open.delete(k)); render(); });
  practice.addEventListener('click', event => {
    if (!difficultEntries().length) event.preventDefault();
  });
  clearButton.addEventListener('click', () => {
    const n = difficultEntries().length;
    if (!n) return;
    if (!confirm(`Remove all ${n} words from your difficult list? ` +
      'Their review progress and schedule stay exactly as they are.')) return;
    window.DD_DIFFICULT.save(core.clearAll(window.DD_DIFFICULT.load()));
    status.textContent = 'Difficult list cleared. Review progress was not touched.';
  });
  list.addEventListener('click', event => {
    const eye = event.target.closest('[data-eye]');
    if (eye) {
      const key = eye.dataset.eye;
      open.has(key) ? open.delete(key) : open.add(key);
      render();
      list.querySelector(`[data-eye="${CSS.escape(key)}"]`)?.focus();
      return;
    }
    const listen = event.target.closest('[data-listen]');
    if (listen) {
      window.DD_SPEECH.play(listen.dataset.listen, { rate: 0.9, voice: '' },
        text => { status.textContent = text; });
      return;
    }
    const remove = event.target.closest('[data-remove]');
    if (remove) {
      window.DD_DIFFICULT.save(core.setDifficult(
        window.DD_DIFFICULT.load(), remove.dataset.remove, false));
      status.textContent = `${remove.dataset.german} removed from difficult words. ` +
        'Its review progress stays.';
    }
  });

  /* ---- Cloud sync: same payload/config as review + session ---- */
  const syncCore = window.DD_SYNC;
  let cloudConfig = null;
  try {
    const parsed = JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null');
    if (parsed && parsed.url && parsed.code) cloudConfig = parsed;
  } catch { /* not connected */ }
  let merging = false;
  let syncTimer = null;

  function progressPayload() {
    let selection = null;
    try { selection = JSON.parse(localStorage.getItem(SELECTION_KEY) || 'null'); } catch { /* none */ }
    return {
      app: 'deutsch-daily-srs', version: 1,
      exportedAt: new Date().toISOString(), state, selection,
      difficult: window.DD_DIFFICULT.load(), lists: window.DD_LISTS.load()
    };
  }

  async function cloudSync() {
    if (!cloudConfig) return;
    try {
      const headers = { 'X-Sync-Code': syncCore.normalizeSyncCode(cloudConfig.code) };
      const pulled = await fetch(cloudConfig.url + '/progress', { headers });
      if (pulled.status === 200) {
        const data = await pulled.json().catch(() => null);
        if (data && data.payload && !syncCore.progressPayloadProblem(data.payload)) {
          state = srs.mergeStates(state, data.payload.state).state;
          try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* ignore */ }
          merging = true;
          if (data.payload.difficult) {
            window.DD_DIFFICULT.save(core.mergeDifficult(
              window.DD_DIFFICULT.load(), data.payload.difficult).map);
          }
          if (data.payload.lists) {
            window.DD_LISTS.save(window.DD_LISTS_CORE.mergeStores(
              window.DD_LISTS.load(), data.payload.lists));
          }
          merging = false;
        }
      } else if (pulled.status !== 404) return;
      await fetch(cloudConfig.url + '/progress', {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload: progressPayload() })
      });
    } catch { /* offline: local list is safe, next visit resyncs */ }
  }

  document.addEventListener('dd-lists-changed', () => { render(); if (!merging && cloudConfig) { clearTimeout(syncTimer); syncTimer = setTimeout(cloudSync, 3000); } });
  document.addEventListener('dd-difficult-changed', () => {
    render();
    if (!merging && cloudConfig) {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(cloudSync, 3000);
    }
  });

  render();
  cloudSync();
})();
