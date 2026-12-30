(() => {
  'use strict';
  const entries = window.DD_VOCAB_ENTRIES;
  const srs = window.DD_SRS;
  const root = document.querySelector('#review-root');
  const STATE_KEY = 'deutsch-daily-srs-v1';
  const SELECTION_KEY = 'deutsch-daily-srs-selection-v1';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let state = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
    if (parsed && typeof parsed === 'object') state = parsed;
  } catch { /* start fresh */ }
  let selection = null;
  try {
    const parsed = JSON.parse(localStorage.getItem(SELECTION_KEY) || 'null');
    if (parsed && Array.isArray(parsed.topics)) selection = parsed;
  } catch { /* start fresh */ }
  if (!selection) selection = { topics: [], direction: 'en-de', size: 20 };

  const topicNames = window.DD_VOCAB_TOPIC_NAMES;
  let session = null;

  function saveState() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* storage full/blocked */ }
  }
  function saveSelection() {
    try { localStorage.setItem(SELECTION_KEY, JSON.stringify(selection)); } catch { /* ignore */ }
  }
  function selectedEntries() {
    const chosen = new Set(selection.topics);
    return entries.filter(entry => entry.topics.some(topic => chosen.has(topic)));
  }
  function topicStats(name) {
    return srs.stats(entries.filter(e => e.topics.includes(name)), state);
  }

  function setup() {
    session = null;
    const pool = selectedEntries();
    const totals = srs.stats(pool, state);
    const checkboxes = topicNames.map(name => {
      const s = topicStats(name);
      const checked = selection.topics.includes(name) ? 'checked' : '';
      const due = s.due ? ` · <strong>${s.due} due</strong>` : '';
      return `<label class="picker-row review-topic"><input type="checkbox" name="topic" value="${esc(name)}" ${checked}>` +
        `<span>${esc(name)}<small>${s.total} words · ${s.learned} learned${due}</small></span></label>`;
    }).join('');
    root.innerHTML = `
      <form id="review-setup" class="stack">
        <fieldset class="topic-choices review-topics">
          <legend>Topics you have done</legend>
          <div class="actions">
            <button class="btn" type="button" data-select="all">Select all</button>
            <button class="btn" type="button" data-select="none">Select none</button>
          </div>
          <div class="review-topic-grid">${checkboxes}</div>
        </fieldset>
        <div class="topic-controls">
          <label>Direction
            <select name="direction">
              <option value="en-de" ${selection.direction === 'en-de' ? 'selected' : ''}>English → German</option>
              <option value="de-en" ${selection.direction === 'de-en' ? 'selected' : ''}>German → English</option>
              <option value="mixed" ${selection.direction === 'mixed' ? 'selected' : ''}>Mixed both ways</option>
            </select>
          </label>
          <label>Session size
            <select name="size">
              ${[10, 20, 30, 50].map(n => `<option value="${n}" ${selection.size === n ? 'selected' : ''}>${n} cards</option>`).join('')}
            </select>
          </label>
        </div>
        <p class="muted" role="status" id="review-summary">${pool.length
          ? `${pool.length} words in the selected topics · <strong>${totals.due} due today</strong> · ${totals.learned} learned · ${totals.fresh} new. Due words come first.`
          : 'Select at least one topic to start.'}</p>
        <div class="actions">
          <button class="btn primary" type="submit" ${pool.length ? '' : 'disabled'}>Start review</button>
          <a class="btn" href="./vocabulary.html">Back to vocabulary</a>
        </div>
      </form>`;
    const form = root.querySelector('form');
    form.addEventListener('change', () => {
      selection.topics = [...form.querySelectorAll('input[name=topic]:checked')].map(input => input.value);
      selection.direction = form.direction.value;
      selection.size = Number(form.size.value);
      saveSelection();
      const poolNow = selectedEntries();
      const totalsNow = srs.stats(poolNow, state);
      root.querySelector('#review-summary').innerHTML = poolNow.length
        ? `${poolNow.length} words in the selected topics · <strong>${totalsNow.due} due today</strong> · ${totalsNow.learned} learned · ${totalsNow.fresh} new. Due words come first.`
        : 'Select at least one topic to start.';
      form.querySelector('[type=submit]').disabled = !poolNow.length;
    });
    form.querySelector('[data-select=all]').addEventListener('click', () => {
      selection.topics = [...topicNames]; saveSelection(); setup();
    });
    form.querySelector('[data-select=none]').addEventListener('click', () => {
      selection.topics = []; saveSelection(); setup();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const queue = srs.buildQueue(selectedEntries(), state, { size: selection.size });
      if (!queue.length) return;
      session = {
        queue, index: 0, revealed: false, reviewed: 0,
        again: 0, goodOrEasy: 0, requeued: new Set()
      };
      card();
    });
  }

  function directionFor(entry) {
    if (selection.direction === 'mixed') {
      /* Stable per word per day, so a requeued card keeps its direction. */
      const seed = srs.keyFor(entry) + srs.dayStart();
      let hash = 0;
      for (const ch of seed) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
      return hash % 2 ? 'de-en' : 'en-de';
    }
    return selection.direction;
  }

  function card() {
    const entry = session.queue[session.index];
    if (!entry) return summary();
    const direction = directionFor(entry);
    const prompt = direction === 'en-de' ? entry.english : entry.german;
    const answer = direction === 'en-de' ? entry.german : entry.english;
    const cardState = state[srs.keyFor(entry)] || srs.newCard();
    const previews = [0, 1, 2, 3].map(q => srs.intervalLabel(srs.grade(cardState, q).interval));
    const total = session.queue.length;
    root.innerHTML = `
      <div class="stack review-session">
        <div class="spread">
          <strong>${session.index + 1} of ${total}</strong>
          <span class="pill">${esc(srs.primaryTopic(entry))} · ${esc(entry.category)}</span>
          <button class="btn link" type="button" data-review="quit">End session</button>
        </div>
        <progress max="${total}" value="${session.index}" aria-label="Review progress"></progress>
        <p class="muted small">${direction === 'en-de' ? 'Say it in German' : 'What does it mean in English?'}</p>
        <p class="prompt" ${direction === 'de-en' ? 'lang="de"' : ''}>${esc(prompt)}</p>
        ${session.revealed ? `
          <div class="feedback">
            <p class="prompt" ${direction === 'en-de' ? 'lang="de"' : ''}>${esc(answer)}</p>
            <div class="actions">
              <button class="btn" type="button" data-review="audio">🔊 Listen to German</button>
            </div>
            <p class="muted small">How well did you know it? Keys 1–4 work too.</p>
            <div class="actions review-grades">
              <button class="btn warm" type="button" data-grade="0">Again<small>this session + ${previews[0]}</small></button>
              <button class="btn" type="button" data-grade="1">Hard<small>${previews[1]}</small></button>
              <button class="btn primary" type="button" data-grade="2">Good<small>${previews[2]}</small></button>
              <button class="btn soft" type="button" data-grade="3">Easy<small>${previews[3]}</small></button>
            </div>
          </div>` : `
          <div class="actions">
            <button class="btn primary" type="button" data-review="reveal">Show answer</button>
          </div>
          <p class="muted small">Say the answer out loud first, then reveal. Press Space to reveal.</p>`}
        <p class="status" role="status" aria-live="polite" id="review-status"></p>
      </div>`;
    root.querySelector('[data-review=quit]').addEventListener('click', summary);
    root.querySelector('[data-review=reveal]')?.addEventListener('click', reveal);
    root.querySelector('[data-review=audio]')?.addEventListener('click', () => {
      window.DD_SPEECH.play(entry.german, { rate: 0.9, voice: '' },
        text => { root.querySelector('#review-status').textContent = text; });
    });
    root.querySelectorAll('[data-grade]').forEach(button =>
      button.addEventListener('click', () => grade(Number(button.dataset.grade))));
    if (session.revealed) root.querySelector('[data-grade="2"]')?.focus();
    else root.querySelector('[data-review=reveal]')?.focus();
  }

  function reveal() {
    if (!session || session.revealed) return;
    session.revealed = true;
    card();
  }

  function grade(quality) {
    const entry = session.queue[session.index];
    const key = srs.keyFor(entry);
    state[key] = srs.grade(state[key] || srs.newCard(), quality);
    saveState();
    session.reviewed += 1;
    if (quality === 0) {
      session.again += 1;
      /* Bring it back a few cards later, at most twice per session. */
      const times = session.requeued.get(key) || 0;
      if (times < 2) {
        session.requeued.set(key, times + 1);
        const at = Math.min(session.queue.length, session.index + 4);
        session.queue.splice(at, 0, entry);
      }
    }
    if (quality >= 2) session.goodOrEasy += 1;
    session.index += 1;
    session.revealed = false;
    card();
  }

  function summary() {
    const totals = srs.stats(selectedEntries(), state);
    const accuracy = session && session.reviewed
      ? Math.round(session.goodOrEasy / session.reviewed * 100) : 0;
    root.innerHTML = `
      <div class="topic-result stack">
        <h2>Session complete</h2>
        <p><strong>${session ? session.reviewed : 0} cards reviewed</strong> · ${accuracy}% Good or Easy · ${session ? session.again : 0} marked Again.</p>
        <p class="muted">${totals.due} words still due today in your selected topics · ${totals.learned} learned so far · ${totals.fresh} new words remaining. Come back tomorrow — the gaps are what make it stick.</p>
        <div class="actions">
          <button class="btn primary" type="button" data-review="again">Review more</button>
          <button class="btn" type="button" data-review="setup">Change topics</button>
          <a class="btn" href="./vocabulary.html">Back to vocabulary</a>
        </div>
      </div>`;
    root.querySelector('[data-review=again]').addEventListener('click', () => {
      const queue = srs.buildQueue(selectedEntries(), state, { size: selection.size });
      if (!queue.length) return setup();
      session = { queue, index: 0, revealed: false, reviewed: 0, again: 0, goodOrEasy: 0, requeued: new Set() };
      card();
    });
    root.querySelector('[data-review=setup]').addEventListener('click', setup);
  }

  document.addEventListener('keydown', event => {
    if (!session || event.target.matches('input, select, textarea')) return;
    if (!session.revealed && (event.code === 'Space' || event.code === 'Enter')) {
      if (event.target.closest('button')) return;
      event.preventDefault();
      reveal();
    } else if (session.revealed && ['1', '2', '3', '4'].includes(event.key)) {
      grade(Number(event.key) - 1);
    }
  });

  setup();
})();
