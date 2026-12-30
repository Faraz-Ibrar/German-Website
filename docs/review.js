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
              ${[10, 20, 30, 50, 100, 200, 500, 1000].map(n => `<option value="${n}" ${selection.size === n ? 'selected' : ''}>${n} cards</option>`).join('')}
              <option value="all" ${selection.size === 'all' ? 'selected' : ''}>All selected words</option>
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
      selection.size = form.size.value === 'all' ? 'all' : Number(form.size.value);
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
      session = newSession(queue);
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

  function newSession(queue) {
    return {
      queue, index: 0, revealed: false, reviewed: 0,
      counts: { superHard: 0, repeat: 0, days: {} },
      repeatCounts: new Map()
    };
  }

  function card() {
    const entry = session.queue[session.index];
    if (!entry) return summary();
    const direction = directionFor(entry);
    const prompt = direction === 'en-de' ? entry.english : entry.german;
    const answer = direction === 'en-de' ? entry.german : entry.english;
    const repeatAfter = srs.repeatSpacing(session.repeatCounts.get(srs.keyFor(entry)) || 0);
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
            <p class="muted small">When should this word come back? Keys: S = Super hard, R = Repeat, 1–8 = days.</p>
            <div class="review-grades" role="group" aria-label="Choose when this word returns">
              <button class="btn grade-super" type="button" data-choice="super">Super hard<small>after 2 cards + tomorrow</small></button>
              <button class="btn grade-repeat" type="button" data-choice="repeat">Repeat<small>after ${repeatAfter} cards + tomorrow</small></button>
              ${[1,2,3,4,5,6,7,8].map(n => `<button class="btn grade-day grade-day-${n}" type="button" data-choice="days" data-days="${n}">${n} ${n === 1 ? 'day' : 'days'}<small>key ${n}</small></button>`).join('')}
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
    root.querySelectorAll('[data-choice]').forEach(button =>
      button.addEventListener('click', () => choose(button.dataset.choice, Number(button.dataset.days || 0))));
    if (session.revealed) root.querySelector('[data-choice="repeat"]')?.focus();
    else root.querySelector('[data-review=reveal]')?.focus();
  }

  function reveal() {
    if (!session || session.revealed) return;
    session.revealed = true;
    card();
  }

  function choose(choice, days) {
    if (!session || !session.revealed) return;
    const entry = session.queue[session.index];
    const key = srs.keyFor(entry);
    const existing = state[key] || srs.newCard();
    session.reviewed += 1;
    if (choice === 'days') {
      state[key] = srs.scheduleDays(existing, days);
      session.counts.days[days] = (session.counts.days[days] || 0) + 1;
    } else if (choice === 'repeat') {
      state[key] = srs.scheduleRepeat(existing);
      session.counts.repeat += 1;
      const times = session.repeatCounts.get(key) || 0;
      session.repeatCounts.set(key, times + 1);
      session.queue = srs.requeueAfter(session.queue, session.index, entry, srs.repeatSpacing(times));
    } else if (choice === 'super') {
      state[key] = srs.scheduleRepeat(existing);
      session.counts.superHard += 1;
      session.queue = srs.requeueAfter(session.queue, session.index, entry, srs.SUPER_HARD_SPACING);
    } else return;
    saveState();
    session.index += 1;
    session.revealed = false;
    card();
  }

  function summary() {
    const totals = srs.stats(selectedEntries(), state);
    const counts = session ? session.counts : { superHard: 0, repeat: 0, days: {} };
    const daySummary = Object.keys(counts.days).sort((a, b) => a - b)
      .map(n => `${counts.days[n]} → ${n} ${n === '1' ? 'day' : 'days'}`).join(' · ');
    root.innerHTML = `
      <div class="topic-result stack">
        <h2>Session complete</h2>
        <p><strong>${session ? session.reviewed : 0} cards reviewed</strong> · ${counts.superHard} Super hard · ${counts.repeat} Repeat${daySummary ? ' · ' + daySummary : ''}.</p>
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
      session = newSession(queue);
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
    } else if (session.revealed && /^[1-8]$/.test(event.key)) {
      choose('days', Number(event.key));
    } else if (session.revealed && (event.key === 'r' || event.key === 'R')) {
      choose('repeat');
    } else if (session.revealed && (event.key === 's' || event.key === 'S')) {
      choose('super');
    }
  });

  /* ---- Manual sync bridge (export / import) ---- */
  const syncStatus = document.querySelector('#sync-status');
  function setSyncStatus(text) { if (syncStatus) syncStatus.textContent = text; }
  function exportPayload() {
    return JSON.stringify({
      app: 'deutsch-daily-srs', version: 1,
      exportedAt: new Date().toISOString(), state, selection
    });
  }
  document.querySelector('#sync-export')?.addEventListener('click', () => {
    const blob = new Blob([exportPayload()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'deutsch-daily-review-progress.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSyncStatus('Progress downloaded. Import that file on your other device.');
  });
  document.querySelector('#sync-copy')?.addEventListener('click', async () => {
    const code = exportPayload();
    const box = document.querySelector('#sync-code');
    try {
      await navigator.clipboard.writeText(code);
      setSyncStatus('Sync code copied. Paste it into Import on your other device.');
    } catch {
      if (box) { box.value = code; box.select(); }
      setSyncStatus('Copy was blocked by the browser — the code is in the box below, copy it manually.');
    }
  });
  function importFromText(text, sourceLabel) {
    let parsed;
    try { parsed = JSON.parse(text); } catch {
      setSyncStatus('That ' + sourceLabel + ' is not valid sync data. Nothing was changed.');
      return;
    }
    const incoming = parsed && parsed.app === 'deutsch-daily-srs' ? parsed.state
      : (parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null);
    if (!incoming || typeof incoming !== 'object') {
      setSyncStatus('That ' + sourceLabel + ' does not contain review progress. Nothing was changed.');
      return;
    }
    const wordCount = Object.keys(incoming).length;
    if (!wordCount) { setSyncStatus('That ' + sourceLabel + ' is empty. Nothing was changed.'); return; }
    if (!confirm('Import ' + wordCount + ' word records from ' + sourceLabel +
      '? They will be merged with this device — for each word, the later review wins.')) return;
    const result = srs.mergeStates(state, incoming);
    state = result.state;
    saveState();
    if (parsed.selection && Array.isArray(parsed.selection.topics)) {
      selection.topics = [...new Set([...selection.topics, ...parsed.selection.topics])];
      saveSelection();
    }
    setSyncStatus('Imported: ' + result.added + ' new words added, ' + result.updated +
      ' updated, ' + result.kept + ' kept as-is on this device' +
      (result.skipped ? ', ' + result.skipped + ' invalid records skipped' : '') + '.');
    setup();
  }
  const fileInput = document.querySelector('#sync-import-file');
  document.querySelector('#sync-import-file-btn')?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    file.text().then(text => importFromText(text, 'file'))
      .catch(() => setSyncStatus('Could not read that file. Nothing was changed.'));
    fileInput.value = '';
  });
  document.querySelector('#sync-import-code')?.addEventListener('click', () => {
    const box = document.querySelector('#sync-code');
    const text = box ? box.value.trim() : '';
    if (!text) { setSyncStatus('Paste a sync code first.'); return; }
    importFromText(text, 'pasted code');
  });

  setup();
})();
