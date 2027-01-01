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
  const sort = document.querySelector('#difficult-sort');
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
      return `<span class="difficult-stat">${dueText(card)}</span>` +
        '<span class="difficult-stat muted">FSRS starts after your first grade</span>';
    }
    return `<span class="difficult-stat">Stability <strong>${card.fsrs.stability.toFixed(1)}d</strong></span>` +
      `<span class="difficult-stat">Difficulty <strong>${card.fsrs.difficulty.toFixed(1)}/10</strong></span>` +
      `<span class="difficult-stat">Recall now <strong>${Math.round((recall ?? 0) * 100)}%</strong></span>` +
      `<span class="difficult-stat">${dueText(card)}</span>`;
  }

  function difficultEntries() {
    const map = window.DD_DIFFICULT.load();
    const active = new Set(core.activeKeys(map));
    return entries
      .filter(entry => active.has(srs.keyFor(entry)))
      .map(entry => ({ entry, addedAt: map[srs.keyFor(entry)].addedAt || 0 }));
  }

  function render() {
    const all = difficultEntries();
    const query = search.value.trim().toLocaleLowerCase('de');
    let rows = all.filter(({ entry }) =>
      !query || (entry.german + ' ' + entry.english).toLocaleLowerCase('de').includes(query));
    if (sort.value === 'recent') rows.sort((a, b) => b.addedAt - a.addedAt);
    else if (sort.value === 'az') {
      rows.sort((a, b) => a.entry.german.localeCompare(b.entry.german, 'de'));
    } else {
      rows.sort((a, b) =>
        (srs.fsrsRetrievability(state[srs.keyFor(a.entry)]) ?? 0) -
        (srs.fsrsRetrievability(state[srs.keyFor(b.entry)]) ?? 0));
    }
    count.textContent = all.length
      ? `${all.length} difficult ${all.length === 1 ? 'word' : 'words'}` +
        (query ? ` · ${rows.length} matching your search` : '')
      : '';
    practice.classList.toggle('is-disabled', !all.length);
    practice.setAttribute('aria-disabled', String(!all.length));
    clearButton.disabled = !all.length;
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
      list.innerHTML = '<p class="empty">No difficult words match your search.</p>';
      return;
    }
    list.innerHTML = rows.map(({ entry }) => {
      const perfekt = perfektFor(entry);
      return `<article class="difficult-row">
        ${window.DD_DIFFICULT.starHtml(entry)}
        <div class="difficult-word">
          <strong lang="de" translate="no">${articleHtml(entry.german)}</strong>
          <span class="difficult-english">${esc(entry.english)}</span>
          <small class="muted">${esc(srs.primaryTopic(entry))} · ${esc(entry.category)}</small>
          ${perfekt ? `<small class="difficult-perfekt" lang="de" translate="no">Perfekt: ${esc(perfekt)}</small>` : ''}
        </div>
        <div class="difficult-stats">${statsHtml(entry)}</div>
        <div class="difficult-actions">
          <button class="btn difficult-listen" type="button" data-listen="${esc(entry.german)}" aria-label="Listen to ${esc(entry.german)}">${SPEAKER} Listen</button>
          ${perfekt ? `<button class="btn difficult-listen" type="button" data-listen="${esc(perfekt)}" aria-label="Listen to Perfekt form ${esc(perfekt)}">${SPEAKER} Perfekt</button>` : ''}
          <button class="btn difficult-remove" type="button" data-remove="${esc(srs.keyFor(entry))}" data-german="${esc(entry.german)}">Remove</button>
        </div>
      </article>`;
    }).join('');
  }

  search.addEventListener('input', render);
  sort.addEventListener('change', render);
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
      difficult: window.DD_DIFFICULT.load()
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
          if (data.payload.difficult) {
            merging = true;
            window.DD_DIFFICULT.save(core.mergeDifficult(
              window.DD_DIFFICULT.load(), data.payload.difficult).map);
            merging = false;
          }
        }
      } else if (pulled.status !== 404) return;
      await fetch(cloudConfig.url + '/progress', {
        method: 'PUT',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload: progressPayload() })
      });
    } catch { /* offline: local list is safe, next visit resyncs */ }
  }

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
