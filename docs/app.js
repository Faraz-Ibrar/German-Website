(function () {
  'use strict';
  const D = globalThis.DD;
  const root = document.querySelector('#main');
  const dialog = document.querySelector('#dialog');
  const toast = document.querySelector('#toast');
  const local = ['127.0.0.1', 'localhost'].includes(location.hostname) &&
    ['/', '/index.html'].includes(location.pathname);
  const key = 'deutsch-daily-v2';
  const esc = (text = '') => String(text).replace(/[&<>"']/g, value =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[value]);
  const icons = {
    book: '<path d="M12 6c-3-2-6-2.5-9-1.5v14C6 17.5 9 18 12 20c3-2 6-2.5 9-1.5v-14C18 3.5 15 4 12 6Zm0 0v14"/>',
    home: '<path d="m3 10 9-7 9 7M5 9v11h14V9m-10 11v-7h6v7"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
    chart: '<path d="M4 3v17h16M8 16v-4m4 4V8m4 8V5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m9.4 3-.6 2.4-1.7 1L4.7 6l-1.8 3.1 1.7 1.9v2l-1.7 1.9L4.7 18l2.4-.4 1.7 1 .6 2.4h5.2l.6-2.4 1.7-1 2.4.4 1.8-3.1-1.7-1.9v-2l1.7-1.9L19.3 6l-2.4.4-1.7-1-.6-2.4Z"/>',
    upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
    download: '<path d="M12 3v13m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    swap: '<path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4"/>',
    bolt: '<path d="m13 2-8 12h6l-1 8 9-12h-6l1-8Z"/>',
    type: '<path d="M3 20 9 4l6 16M5 15h8m3-2a3 3 0 1 1 5 2v5m0-5c-6 0-5 6 0 4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
    message: '<path d="M4 5h16v12H9l-5 4V5Zm4 4h8m-8 4h5"/>',
    volume: '<path d="M3 9h4l5-4v14l-5-4H3Zm13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeOff: '<path d="m3 3 18 18M10 6.2a11 11 0 0 1 2-.2c6.5 0 10 6 10 6a15 15 0 0 1-2.8 3.2M6.3 7.5A16 16 0 0 0 2 12s3.5 6 10 6c1.7 0 3.2-.4 4.5-1M10.2 10.2a2.5 2.5 0 0 0 3.6 3.6"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    play: '<path d="m8 5 12 7-12 7V5Z"/>'
  };
  const svg = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (icons[name] ?? '') + '</svg>';
  const sectionIcons = ['book', 'bolt', 'type', 'clock', 'layers', 'message'];
  const { weeks } = globalThis.DD_LESSONS;
  document.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = svg(node.dataset.icon); });

  const validDraft = item => Array.isArray(item?.questions) && item.questions.length && Array.isArray(item.attempts) &&
    Number.isInteger(item.index) && item.index >= 0 && item.index < item.questions.length && D.validDate(item.date);

  function saneState(raw) {
    const target = D.empty();
    if (!raw || raw.version !== 2 || !Array.isArray(raw.sessions)) return target;
    for (const name of ['days', 'anki', 'extra', 'notes', 'reviews']) {
      if (raw[name] && typeof raw[name] === 'object' && !Array.isArray(raw[name])) target[name] = raw[name];
    }
    for (const [id, card] of Object.entries(target.extra)) {
      if (id.startsWith('week:') && card?.tag === 'Week 1' && typeof card.front === 'string' && typeof card.back === 'string') {
        card.section = D.workbookSection(card.front, card.back);
      }
    }
    target.sessions = raw.sessions;
    target.settings = D.settingsFrom(raw.settings);
    target.studyDate = D.validDate(raw.studyDate) ? raw.studyDate : '';
    for (const [slot, item] of Object.entries(raw.drafts ?? {})) {
      if ((slot === 'retry' || /^(day|week):\d{4}-\d{2}-\d{2}$/.test(slot)) && validDraft(item)) target.drafts[slot] = { ...item, slot };
    }
    if (Object.hasOwn(target.drafts, raw.resumeKey)) target.resumeKey = raw.resumeKey;
    if (validDraft(raw.draft)) {
      const old = raw.draft;
      const weekStart = old.type === 'Weekly mix' ? D.shift(old.date, -6) : '';
      const slot = old.type === 'Retry' ? 'retry' : weekStart ? 'week:' + weekStart : 'day:' + old.date;
      target.drafts[slot] ??= { ...old, slot, weekStart };
      target.resumeKey ||= slot;
    }
    return target;
  }
  let state = D.empty();
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    state = saneState(stored);
    if (!stored) {
      const legacy = JSON.parse(localStorage.getItem('deutsch-daily-v1'));
      const ids = new Map(D.cards.map(card => [card.legacy, card.id]));
      for (const [date, data] of Object.entries(legacy?.days ?? {})) {
        state.days[date] = (data.ids ?? []).map(id => ids.get(id)).filter(Boolean);
        if (data.notes) state.notes[date] = data.notes;
      }
      state.sessions = (legacy?.sessions ?? []).map((session, index) => ({
        ...session, id: 'legacy-' + index, type: session.retry ? 'Retry' : session.weekly ? 'Weekly mix' : 'Translation',
        ratings: { hard: 0, medium: 0, easy: 0 }
      }));
    }
  } catch { /* A fresh session is still usable if storage is unavailable. */ }
  let history = D.timeline(state);
  let current = D.dayOf(Date.now(), state.settings.cutoff);
  const initializeCourse = !state.settings.courseStart;
  if (initializeCourse) state.settings.courseStart = current;
  let date = state.studyDate || current;
  let mode = 'mixed';
  let format = 'translate';
  let draft = state.drafts[state.resumeKey] ?? null;
  let summary = null;
  let pickerSelection, pickerDate, syncEnabled = false, syncBusy = false;
  let orderIndexes = [];
  let toastTimer;
  const dateLabel = (key, full = false) => new Intl.DateTimeFormat('en-GB', {
    ...(full ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' }),
    ...(key.slice(0, 4) !== current.slice(0, 4) ? { year: 'numeric' } : {})
  })
    .format(new Date(key + 'T12:00:00'));
  const validDate = D.validDate;
  const calendarWeek = () => D.studyWeek(date, state.settings.courseStart);
  const weekName = week => weeks[week.index] ? 'Week ' + (week.index + 1) + ' · ' + weeks[week.index][0] : 'Week of ' + dateLabel(week.first);
  const slotFor = type => type === 'retry' ? 'retry' : type === 'weekly' ? 'week:' + calendarWeek().first : 'day:' + date;
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      say('Browser storage is unavailable or full. Export a backup before closing.');
    }
  };
  const persistDraft = () => {
    if (draft && !draft.sample) {
      state.drafts[draft.slot] = draft;
      state.resumeKey = draft.slot;
      save();
    }
  };
  function say(text) {
    toast.textContent = text;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.textContent = ''; }, 5700);
  }
  const button = (label, action, style = '', icon = '', value = '', extra = '') => '<button type="button" class="btn ' +
    style + '" data-action="' + action + '" data-value="' + esc(value) + '" ' + extra + '>' +
    (icon ? svg(icon) : '') + esc(label) + '</button>';
  const audio = (text, label = 'Hear German', slow = false, mini = false) => mini
    ? '<button type="button" class="icon-btn" data-action="audio" data-value="' + esc(text) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + svg('volume') + '</button>'
    : button(label, slow ? 'slow' : 'audio', 'soft', 'volume', text);
  function desktopSyncButton(style) {
    return local ? '<span data-desktop-sync' + (syncEnabled ? '' : ' hidden') + '>' +
      button('Sync from Anki', 'sync-now', style, 'download', '', syncBusy ? 'disabled aria-busy="true"' : '') + '</span>' : '';
  }
  const pill = (text, warm = false) => '<span class="pill' + (warm ? ' red' : '') + '">' + esc(text) + '</span>';
  const words = text => {
    let out = '';
    let cursor = 0;
    for (const match of text.matchAll(/[\p{L}\p{M}0-9]+(?:[-’'][\p{L}\p{M}0-9]+)*/gu)) {
      out += esc(text.slice(cursor, match.index)) + '<button type="button" lang="de" class="word" data-action="word" data-value="' +
        esc(match[0]) + '" title="Meaning and pronunciation">' + esc(match[0]) + '</button>';
      cursor = match.index + match[0].length;
    }
    return out + esc(text.slice(cursor));
  };
  const translations = [['mixed', 'Both ways'], ['en-de', 'English to German'], ['de-en', 'German to English']];
  const formats = [['translate', 'Translation'], ['listen', 'Listen & type'], ['gap', 'Fill the gap'], ['order', 'Word order']];
  const optionList = (pairs, selected) => pairs.map(([value, label]) =>
    '<option value="' + esc(value) + '"' + (String(value) === String(selected) ? ' selected' : '') + '>' + esc(label) + '</option>').join('');
  const revision = globalThis.DDRevision.create({ root, button, pill, words, audio, svg, esc, dateLabel, say });

  function studyCalendar() {
    const week = calendarWeek();
    const lesson = week.lessons[week.day];
    const options = weeks.map((_, index) => [D.shift(state.settings.courseStart, index * 7), weekName({ index })]);
    if (!weeks[week.index]) options.unshift([week.first, weekName(week)]);
    const completedDays = new Set(state.sessions.filter(item => !item.weekStart && item.type !== 'Retry').map(item => item.studyDate || item.date));
    const completedWeek = state.sessions.some(item => item.weekStart === week.first);
    const weeklyDraft = Boolean(state.drafts[slotFor('weekly')]);
    const dailyDraft = Boolean(state.drafts[slotFor('daily')]);
    return `<section id="study-calendar" class="panel pad stack study-calendar" tabindex="-1" aria-labelledby="calendar-title">
      <div class="panel-head"><div><h2 id="calendar-title">Study calendar</h2><p>Choose a day to open its revision, or practise the whole week.</p></div>
        ${button('Today', 'calendar-today', 'soft', 'calendar')}</div>
      <div class="calendar-fields">
        <div class="calendar-week"><label class="field" for="calendar-week">Study week</label><select id="calendar-week">${optionList(options, week.first)}</select></div>
        <form id="calendar-date-form"><label class="field" for="calendar-date">Jump to date</label>
          <div class="actions"><input id="calendar-date" name="date" type="date" required value="${date}"><button type="submit" class="btn">Go</button></div>
        </form>
      </div>
      <div class="spread calendar-week-nav"><div class="actions"><strong>${dateLabel(week.first)} – ${dateLabel(week.last)}</strong>
        ${completedWeek ? pill('Week practised') : ''}</div>
        <div class="actions">${button('Previous week', 'change-week', '', '', D.shift(week.first, -7))}${button('Next week', 'change-week', '', '', D.shift(week.first, 7))}</div>
      </div>
      <div class="calendar-days" aria-label="Days in selected week">${week.dates.map((day, index) => {
        const label = week.lessons.length ? 'Day ' + (week.index * 7 + index + 1) : new Intl.DateTimeFormat('en', { weekday: 'short' }).format(new Date(day + 'T12:00:00'));
        const status = completedDays.has(day) ? 'Practised' : state.drafts['day:' + day] ? 'In progress' : history[day] || state.days[day] ? 'Anki cards' : day === current ? 'Today' : '';
        return `<button type="button" class="calendar-day" data-action="view-day" data-value="${day}" aria-controls="revision"
          aria-pressed="${date === day}" title="Open revision for ${dateLabel(day, true)}">
          <strong>${label}</strong><span>${dateLabel(day)}</span>${status ? '<small>' + status + '</small>' : ''}
        </button>`;
      }).join('')}</div>
      <div class="calendar-focus">
        <div><h3>${esc(lesson?.title ?? 'General A1 practice')}</h3><p class="small muted">${esc(lesson?.task ?? 'Use the cards recorded for this date or practise a general A1 mix.')}</p></div>
        <div class="actions">${button(dailyDraft ? 'Resume this day' : 'Practise this day', dailyDraft ? 'resume' : 'setup', 'primary', 'play', slotFor('daily'))}
        ${button(weeklyDraft ? 'Resume this week' : 'Practise this week', weeklyDraft ? 'resume' : 'weekly', '', 'calendar', slotFor('weekly'))}</div>
      </div>
    </section>`;
  }

  function today() {
    const active = D.activity(state, date, history);
    const week = calendarWeek();
    const slot = slotFor('daily');
    const resume = Boolean(state.drafts[slot]);
    const target = state.settings.goal;
    return `
    <section class="hero" aria-labelledby="today-title">
      <div class="hero-copy">
        <div class="date-line">${svg('calendar')} ${dateLabel(date, true)}${date === current ? ' · Today' : ''}</div>
        <h1 id="today-title">Your daily<br><em>German practice.</em></h1>
        <p>Bring in your Anki cards, hear how German sounds, and practise translating what you studied.</p>
        <div class="actions">
          ${desktopSyncButton('primary')}
          ${button('Add Anki activity', 'picker', syncEnabled ? '' : 'primary', 'upload', '', 'id="hero-anki-import"')}
          ${button(resume ? 'Resume practice' : 'Start practice', resume ? 'resume' : 'setup', '', 'play', slot)}
        </div>
      </div>
      <div class="art" aria-hidden="true">
        <div class="art-card back"></div><div class="art-card middle"></div>
        <div class="art-card front"><div class="art-top"><span>DEUTSCH</span>${svg('volume')}</div><strong lang="de">Guten Tag!</strong><small>Hello! / Good day!</small></div>
        <span class="art-spark">✦</span><span class="art-spark second">✧</span>
      </div>
    </section>
    ${studyCalendar()}
    <div class="dashboard">
      ${revision.render({ date, active, week, slot, hasDraft: resume })}
      <div class="stack">
        <section class="panel pad stack" aria-labelledby="deck-title">
          <div class="panel-head"><div><h2 id="deck-title">Your Anki sections</h2><p>${active.answers ? active.answers + ' answers logged' : target + ' new cards per section'} · ${active.cards.length ? active.cards.length + ' selected' : '6 sections'}</p></div></div>
          <div class="deck-grid">${D.sections.map((section, i) => {
            const count = active.totals[i];
            return `<button type="button" class="deck-tile" data-action="section" data-value="${i}">
              <span>${svg(sectionIcons[i])}</span><strong>${esc(section)}</strong>
              <small>${count.new} new · ${count.review} reviewed${count.manual ? ' · ' + count.manual + ' selected' : ''}</small>
              <progress max="${target}" value="${Math.min(target, count.new)}" aria-label="${esc(section)} new-card goal"></progress></button>`;
          }).join('')}</div>
        </section>
      </div>
    </div>`;
  }

  function plan() {
    return `<header class="view-head"><h1>Study plan</h1><p>Pair your daily Anki reviews with short, active practice.</p></header>
      <div class="two-col plan">
        <section class="panel pad stack"><h2>After each Anki session</h2>
          <ol>
            <li><strong>Do your due reviews.</strong> Use your Anki limits and aim for the section targets you set here.</li>
            <li><strong>Bring today’s cards in.</strong> Import a scheduling-enabled package or select your studied cards in the picker.</li>
            <li><strong>Revise all six sections you studied.</strong> Say the noun with its article. Listen to one tricky sound, copy it, then say it without the model.</li>
            <li><strong>Translate from memory.</strong> Try the answer first. Read and say the correction. Rate the pattern Hard if you want more like it.</li>
            <li><strong>Close with a short spoken recap.</strong> Revisit due errors tomorrow and use the weekly mix at the end of the week.</li>
          </ol>
          <div class="line-top"><label class="field" for="notes">Notes for ${dateLabel(date, true)}</label>
            <textarea id="notes" rows="3" maxlength="8000" placeholder="A sound, rule, or page to review">${esc(state.notes[date] ?? '')}</textarea>
            <div class="actions">${button('Save notes', 'save-note', 'soft', 'check')}</div>
          </div>
        </section>
        <section class="panel pad stack"><h2>Eight-week guide</h2>
          ${weeks.map(([title, topic, task], i) => `<details><summary>Week ${i + 1} · ${esc(title)}</summary><p>${esc(topic)}</p><p class="muted small">${esc(task)}</p>
            <ol class="guide-days" start="${i * 7 + 1}">${globalThis.DD_LESSONS.daily[i].map((lesson, day) =>
              '<li>' + button(lesson.title, 'view-day', 'link', '', D.shift(state.settings.courseStart, i * 7 + day)) + '</li>').join('')}</ol>
            <div class="actions">${button('Open week ' + (i + 1), 'guide-day', 'soft', 'calendar', D.shift(state.settings.courseStart, i * 7))}</div>
          </details>`).join('')}
        </section>
        <section class="panel pad stack"><h2>Research and A1 practice</h2><p>Recall before checking. Translate both ways and revisit difficult material across days.</p>
          <div class="actions"><a href="https://journals.sagepub.com/doi/full/10.1177/13621688211053525" target="_blank" rel="noopener">Spacing, retrieval and feedback</a>
          <a href="https://journals.sagepub.com/doi/abs/10.1177/0033688209343854" target="_blank" rel="noopener">Practice in both directions</a>
          <a href="https://www.goethe.de/en/spr/prf/ueb/pa1.html" target="_blank" rel="noopener">Goethe A1 exam practice</a></div>
        </section>
      </div>`;
  }
  function progress() {
    const sessions = state.sessions.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.completed ?? 0) - (a.completed ?? 0));
    const recentDays = Array.from({ length: 7 }, (_, i) => D.shift(current, i - 6));
    const practiceDays = new Set(sessions.map(item => item.date));
    let streak = 0;
    for (let day = practiceDays.has(current) ? current : D.shift(current, -1); practiceDays.has(day); day = D.shift(day, -1)) streak++;
    const questions = sessions.reduce((total, item) => total + item.total, 0);
    const correct = sessions.reduce((total, item) => total + item.correct, 0);
    const days = [...new Set([...Object.keys(history), ...Object.keys(state.days)])].filter(validDate).sort().reverse();
    const dailyCounts = recentDays.map(day => sessions.filter(item => item.date === day).reduce((acc, item) => acc + item.total, 0));
    const maxCount = Math.max(1, ...dailyCounts);
    const due = D.dueReviews(state, current);
    const unfinished = Object.values(state.drafts).filter(item => !item.sample);
    return `<header class="view-head"><h1>Progress</h1><p>Review your Anki activity, practice history and spaced retries.</p></header>
      <div class="two-col">
        <div class="stack">
          <section class="panel pad stack"><h2>Practice activity</h2>
            <div class="stat-grid"><div class="stat"><b>${streak}</b>Day streak</div><div class="stat"><b>${questions}</b>Prompts completed</div>
              <div class="stat"><b>${questions ? Math.round(correct * 100 / questions) + '%' : '—'}</b>Correct</div></div>
            <div class="bars" aria-label="Practice prompts answered over the last seven days">
              ${recentDays.map((item, i) => `<div class="bar"><span>${dailyCounts[i]}</span><span class="bar-track" aria-hidden="true"><span class="bar-fill" style="height:${dailyCounts[i] / maxCount * 100}%"></span></span><span>${dateLabel(item)}</span></div>`).join('')}
            </div>
          </section>
          <section class="panel pad stack"><div class="panel-head"><h2>Spaced practice</h2>${pill(due.length + ' due', due.length > 0)}</div>
            <p class="muted">${due.length ? 'Give these patterns another try.' : 'Hard or missed prompts will reappear as they become due.'}</p>
            ${due.slice(0, 5).map(item => '<p class="small" lang="de">' + words(item.pair.de) + '</p>').join('')}
            <div class="actions">${due.length || state.drafts.retry ? button(state.drafts.retry ? 'Resume spaced practice' : 'Practise due items', 'retry', 'primary', 'play') : ''}
            ${button('Open study calendar', 'guide-day', 'soft', 'calendar', date)}</div>
          </section>
          ${unfinished.length ? `<section class="panel pad stack"><h2>In progress</h2>${unfinished.map(item =>
            `<div class="history-row spread"><div><strong>${esc(item.studyTitle || item.type)}</strong><p class="small muted">${dateLabel(item.date)} · ${item.index} / ${item.questions.length} complete</p></div>
            ${button('Resume', 'resume', 'soft', 'play', item.slot)}</div>`).join('')}</section>` : ''}
        </div>
        <div class="stack">
          <section class="panel pad stack"><h2>Anki log</h2>
            ${days.length ? days.slice(0, 14).map(day => {
              const daily = D.activity(state, day, history);
              const totals = daily.totals.reduce((acc, item) => [acc[0] + item.new, acc[1] + item.review, acc[2] + item.manual], [0, 0, 0]);
              return `<div class="history-row"><div class="spread"><strong>${dateLabel(day, true)}</strong>${button('View cards', 'view-day', 'link', '', day)}</div>
              <p class="muted small">${totals[0]} new · ${totals[1]} reviewed · ${daily.answers} Anki answers${totals[2] ? ' · ' + totals[2] + ' selected manually' : ''}</p></div>`;
            }).join('') : '<p class="muted">Imported or manually selected study days will appear here.</p>'}
            ${days.length > 14 ? '<label class="field" for="archive-day">Open another Anki date</label><select id="archive-day">' +
              optionList([['', 'Choose a date'], ...days.map(day => [day, day])], '') + '</select>' : ''}
          </section>
          <section class="panel pad stack"><h2>Session history</h2>
            ${sessions.length ? sessions.map(item => `<div class="history-row"><div class="spread"><strong>${esc(item.studyTitle || item.type)}</strong>${pill(item.correct + ' / ' + item.total)}</div>
              <p class="muted small">${item.weekStart ? 'Study week ' + dateLabel(item.weekStart) + ' – ' + dateLabel(D.shift(item.weekStart, 6)) :
                'Study date ' + dateLabel(item.studyDate || item.date)} · Completed ${dateLabel(item.date)} · ${item.ratings?.hard ?? 0} marked Hard</p></div>`).join('') :
              '<p class="muted">Your first personal session will appear here.</p>'}
            <div class="actions">${button('Export progress', 'backup', 'soft', 'download')}${button('Restore backup', 'restore-open')}</div>
          </section>
        </div>
      </div>`;
  }

  function quiz() {
    if (!draft) return today();
    if (draft.pause) return `<section class="quiz panel pad stack transition-panel">
      <header><h2>${draft.index} of ${draft.questions.length} complete</h2></header>
      <progress max="${draft.questions.length}" value="${draft.index}" aria-label="Session progress"></progress>
      <p class="muted">Take a short break, then try the next block.</p>
      <div class="actions">${button('Continue practice', 'continue', 'primary', 'play')}${button('Back to practice', 'leave')}</div>
    </section>`;
    const q = draft.questions[draft.index];
    const f = draft.feedback;
    const title = { 'to-en': 'German to English', 'to-de': 'English to German', listen: 'Listen & type', gap: 'Fill the gap', order: 'Word order' }[q.kind];
    const origin = { studied: 'From your cards', supplemental: 'Extra A1 practice', related: 'Related to a Hard answer', retry: 'Spaced retry',
      weekly: 'From this week’s cards', course: 'From the A1 study plan' }[q.origin];
    const germanPrompt = q.kind === 'to-en' || q.kind === 'gap';
    const hint = q.kind === 'listen' ? 'Listen, then type the German sentence.' :
      q.kind === 'gap' ? 'Type the word that completes the sentence.' : q.kind === 'order' ? 'Arrange the words into a German sentence.' : '';
    const pieces = q.kind === 'order' ? D.orderTiles(q) : [];
    return `<div class="quiz">
      <header class="view-head"><div class="date-line">${draft.sample ? 'Sample practice' : draft.weekStart ?
        'Weekly practice · ' + dateLabel(draft.weekStart) + ' – ' + dateLabel(D.shift(draft.weekStart, 6)) : dateLabel(draft.date, true)}</div>
        <h1>${title}</h1>${draft.studyTitle ? '<p>' + esc(draft.studyTitle) + '</p>' : ''}</header>
      <section class="panel pad stack">
        <div class="quiz-header"><div class="spread"><strong>Sentence ${draft.index + 1} of ${draft.questions.length}</strong>${pill(D.sections[q.pair.section])}</div>
        <progress max="${draft.questions.length}" value="${draft.index + Number(!!f)}" aria-label="Session progress"></progress><span class="muted small">${origin}</span></div>
        ${q.prompt ? '<div class="prompt" ' + (germanPrompt ? 'lang="de"' : '') + '>' + (germanPrompt ? words(q.prompt) : esc(q.prompt)) + '</div>' : ''}
        ${hint ? '<p class="muted">' + hint + '</p>' : ''}
        ${(q.kind === 'to-en' || q.kind === 'listen' || f) ? '<div class="actions">' +
          audio(q.pair.de) + audio(q.pair.de, 'Slow playback', true) + '</div>' : ''}
        <form id="answer-form">
          <div><label class="field" for="answer">Your answer</label>
            <textarea id="answer" rows="2" maxlength="1000" spellcheck="false" ${q.kind !== 'to-en' ? 'lang="de"' : ''} ${f ? 'readonly' : ''}>${esc(f?.input ?? draft.input ?? '')}</textarea>
          </div>
          ${q.kind === 'order' && !f ? '<div class="letters" aria-label="Word bank">' + pieces.map(([token, i]) =>
            button(token, 'piece', '', '', i, orderIndexes.includes(i) ? 'disabled' : '')).join('') +
            button('Clear order', 'clear-order', 'link') + '</div>' : ''}
          ${q.kind !== 'to-en' && !f ? '<div class="letters" aria-label="Insert a German character">' +
            [...'äöüßÄÖÜ'].map(letter => button(letter, 'letter', '', '', letter, 'aria-label="Insert ' + letter + '"')).join('') + '</div>' : ''}
          ${f ? `<div id="feedback" tabindex="-1" class="feedback ${f.correct ? '' : 'warm'}">
              <strong>${f.correct ? 'Correct' : f.input && !f.revealed ? 'Compare with the model' : 'Model answer'}</strong>
              <div ${q.kind !== 'to-en' ? 'lang="de"' : ''}>${q.answers.map(a => q.kind === 'to-en' ? esc(a) : words(a)).join(' / ')}</div>
              ${q.kind === 'to-en' ? '<p lang="de" class="small">' + words(q.pair.de) + '</p>' : ''}
              <p class="muted small">${esc([q.pair.note, q.pair.source].filter(Boolean).join(' · '))}</p>
              ${f.input && !f.correct && !f.revealed ? '<div class="actions">' + button('My wording is also correct', 'mark', 'soft', 'check') + '</div>' : ''}
              <p class="small"><strong>How difficult was it?</strong></p>
              <div class="actions" aria-label="Difficulty">
                ${[['hard', 'Hard'], ['medium', 'Medium'], ['easy', 'Easy']].map(([value, label]) =>
                  button(label, 'rate', 'rating ' + (value === 'hard' ? 'warm' : ''), '', value, 'aria-pressed="' + (f.rating === value) + '"')).join('')}
              </div>
              ${f.rating === 'hard' ? '<p class="small" role="status">' + (draft.sample ?
                'The sample brings forward related sentences when available.' : 'This pattern will return in spaced practice.') + '</p>' : ''}
            </div>` : ''}
          <div class="actions">
            ${f ? button(draft.index + 1 === draft.questions.length ? 'See results' : 'Next sentence', 'next', 'primary') :
              '<button type="submit" class="btn primary">' + svg('check') + 'Check answer</button>' + button('Reveal answer', 'reveal')}
            ${button('Back to practice', 'leave', 'link')}
          </div>
        </form>
      </section>
    </div>`;
  }
  function results() {
    if (!summary) return today();
    const missed = summary.attempts.filter(item => !item.correct || item.rating === 'hard');
    const score = summary.attempts.filter(item => item.correct).length;
    return `<div class="quiz"><header class="view-head"><h1>Session results</h1></header>
      <section class="panel pad stack"><div class="stat-grid"><div class="stat"><b>${score} / ${summary.attempts.length}</b>Correct</div>
      <div class="stat"><b>${missed.length}</b>To revisit</div><div class="stat"><b>${summary.attempts.filter(item => item.revealed).length}</b>Revealed</div></div>
      <p class="muted">${summary.sample ? 'Sample practice is separate from your personal record.' : 'Your personal practice record is saved.'}</p>
      ${missed.map(item => '<article class="history-row"><strong lang="de">' + words(item.q.pair.de) + '</strong>' +
        '<p class="small muted">' + esc(item.input ? 'Your answer: ' + item.input : 'Answer revealed') + '</p><p>' +
        (item.q.kind === 'to-en' ? esc(item.q.answers[0]) : words(item.q.answers[0])) + '</p></article>').join('')}
      <div class="actions">${button('Back to practice', 'leave', 'primary')}${button('View progress', 'progress', '', 'chart')}</div></section>
    </div>`;
  }

  function render() {
    const route = location.hash.slice(1);
    root.innerHTML = route === 'plan' ? plan() : route === 'progress' ? progress() :
      route === 'quiz' ? quiz() : route === 'results' ? results() : today();
    const menu = ['plan', 'progress'].includes(route) ? route : 'today';
    document.querySelectorAll('[data-route]').forEach(link => {
      if (link.dataset.route === menu) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }
  function go(route) {
    if (location.hash !== '#' + route) window.history.pushState(null, '', '#' + route);
    render();
    window.scrollTo(0, 0);
    root.focus({ preventScroll: true });
  }
  function modal(title, html, kind = '') {
    if (dialog.open) dialog.close();
    dialog.className = kind;
    dialog.innerHTML = '<div class="dialog-head panel-head"><h2 id="dialog-title">' + esc(title) + '</h2>' +
      '<button type="button" class="icon-btn" data-action="close" title="Close" aria-label="Close">' + svg('close') +
      '</button></div><div class="dialog-body stack">' + html + '</div>';
    dialog.showModal();
  }
  function openSetup(type = 'daily') {
    const week = calendarWeek();
    const slot = slotFor(type);
    const saved = state.drafts[slot];
    const hasCards = (type === 'weekly' ? week.dates : [date]).some(day => history[day] || state.days[day]?.length);
    const scope = type === 'weekly' ? weekName(week) + ' · ' + dateLabel(week.first) + ' – ' + dateLabel(week.last) :
      dateLabel(date, true) + (week.lessons.length ? ' · ' + week.lessons[week.day].title : '');
    modal(type === 'weekly' ? 'Weekly practice' : type === 'retry' ? 'Spaced practice' : 'Set up practice', `
      <p><strong>${esc(scope)}</strong></p>
      <p class="muted">${hasCards ? 'Practise the Anki cards from this selection and fill gaps with A1 sentences.' :
        week.lessons.length ? 'Practise topics from the A1 study plan. Your progress is saved for this selection.' :
          'Practise a general A1 mix for this date. Your progress is saved.'}</p>
      <form id="quiz-setup" class="stack" data-type="${type}">
        <div><label class="field" for="learn-format">Exercise</label><select name="format" id="learn-format">${optionList(formats, format)}</select></div>
        <div class="fields"><div><label class="field" for="direction">Direction</label><select name="direction" id="direction">${optionList(translations, mode)}</select></div>
          <div><label class="field" for="learn-size">Sentence count</label><select name="size" id="learn-size">${optionList([50, 60, 70].map(n => [n, n]), state.settings.size)}</select></div></div>
        <div class="actions"><button type="submit" class="btn primary">${svg('play')} ${saved ? 'Replace saved session for this selection' : 'Start session'}</button>${saved ? button('Resume saved session', 'resume', '', '', slot) : ''}</div>
      </form>`);
    dialog.querySelector('#direction').disabled = format !== 'translate';
  }
  function start({ size, direction = 'mixed', format: kind = 'translate', retry = false, weekly = false }) {
    const week = calendarWeek();
    const sessionDate = retry ? current : weekly ? week.first : date;
    const active = weekly ? [...new Map(week.dates
      .flatMap(day => D.activity(state, day, history).cards).map(card => [card.id, card])).values()] :
      D.activity(state, sessionDate, history).cards;
    const course = week.lessons.length && !retry ? { week: week.index, day: week.day } : null;
    const questions = D.build(state, active, sessionDate, { size, direction, format: kind, retry, weekly, course, reviewDate: current, scoped: true });
    if (!questions.length) { say('There are no due items to practise.'); return; }
    draft = { id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : String(Date.now()) + Math.random(),
      date: sessionDate, index: 0, questions, attempts: [], feedback: null, input: '', format: kind, order: [],
      slot: slotFor(retry ? 'retry' : weekly ? 'weekly' : 'daily'), weekStart: weekly ? week.first : '',
      studyTitle: retry ? '' : weekly ? weekName(week) : week.lessons[week.day]?.title ?? '',
      type: retry ? 'Retry' : weekly ? 'Weekly practice' : formats.find(([value]) => value === kind)[1] };
    orderIndexes = [];
    persistDraft();
    if (dialog.open) dialog.close();
    go('quiz');
  }
  function grade(value, revealed = false) {
    if (!draft || draft.feedback) return;
    draft.feedback = { input: value, correct: !revealed && D.grade(draft.questions[draft.index], value), rating: '', revealed };
    persistDraft();
    render();
    root.querySelector('#feedback')?.focus();
  }
  function next() {
    if (!draft?.feedback) return;
    const q = draft.questions[draft.index];
    draft.attempts.push({ q, ...draft.feedback });
    if (!draft.sample) D.schedule(state, current, q, draft.feedback);
    if (draft.index + 1 === draft.questions.length) {
      if (!draft.sample) {
        const ratings = { hard: 0, medium: 0, easy: 0 };
        draft.attempts.forEach(item => { if (item.rating) ratings[item.rating]++; });
        state.sessions.push({ id: draft.id, date: current, studyDate: draft.date, weekStart: draft.weekStart, studyTitle: draft.studyTitle,
          total: draft.questions.length, type: draft.type,
          correct: draft.attempts.filter(item => item.correct).length, completed: Date.now(), ratings });
        delete state.drafts[draft.slot];
        state.resumeKey = '';
        save();
      }
      summary = draft;
      draft = null;
      go('results');
      return;
    }
    draft.index++;
    draft.input = '';
    draft.feedback = null;
    draft.pause = draft.index % 10 === 0;
    draft.order = [];
    orderIndexes = [];
    persistDraft();
    render();
    root.querySelector(draft.pause ? '[data-action="continue"]' : '#answer')?.focus();
  }

  function openPicker() {
    pickerDate = date;
    pickerSelection = new Set(state.days[pickerDate] ?? []);
    modal('Add Anki activity', `
      ${syncEnabled ? `<div class="actions">${desktopSyncButton('primary')}
        <a href="https://ankiweb.net/shared/info/2055492159" target="_blank" rel="noopener" class="btn link">Get AnkiConnect</a></div>` : ''}
      <details open><summary>Import an Anki export</summary>
        <p class="muted small">Export German A1 as an Anki deck package with <strong>Include scheduling information</strong> selected. The site reads the log to find the date, section and cards you answered.</p>
        <p class="muted small">You can also import a text export of selected cards or a Deutsch Daily activity JSON.</p>
        <div class="actions"><input id="anki-file" type="file" aria-label="Anki export" accept=".apkg,.colpkg,.txt,.tsv,.json,text/plain"></div>
      </details>
      <p class="status small" id="import-status" role="status"></p>
      <div class="panel-head"><div><h3>Select cards manually</h3><p class="small muted">Add missing cards or choose what you studied from the deck.</p></div></div>
      <div class="fields">
        <div><label class="field" for="picker-date">Study date</label><input type="date" id="picker-date" value="${pickerDate}"></div>
        <div><label class="field" for="picker-section">Section</label><select id="picker-section">${optionList([[-1, 'All six sections'], ...D.sections.map((label, i) => [i, label])], revision.section)}</select></div>
      </div>
      <input id="card-search" type="search" autocomplete="off" aria-label="Search cards" placeholder="Search card text or meaning">
      <div id="picker-list" class="picker-list" aria-label="Matching cards"></div>
      <div class="spread"><span class="small muted" id="selection-count"></span><div class="actions">${button('Clear manual selection', 'clear-pick', 'link')}${button('Use selected cards', 'save-pick', 'primary', 'check')}</div></div>`);
    drawPicker();
  }
  function drawPicker() {
    const term = D.plain(dialog.querySelector('#card-search')?.value);
    const section = Number(dialog.querySelector('#picker-section')?.value);
    const active = new Set(history[pickerDate]?.cards.keys() ?? []);
    const matches = D.catalog(state).filter(card => (section < 0 || section === card.section) &&
      (!term || [card.front, card.back, card.tag].some(value => D.plain(value).includes(term))));
    dialog.querySelector('#picker-list').innerHTML = matches.slice(0, 100).map(card => {
      const item = D.display(card);
      return `<label class="picker-row"><input type="checkbox" name="card" value="${esc(card.id)}"
        ${(pickerSelection.has(card.id) || active.has(card.id)) ? 'checked' : ''} ${active.has(card.id) ? 'disabled' : ''}>
        <span><strong>${esc(item.title)}</strong><small>${esc(item.meaning)} · ${D.labels[card.section]}${active.has(card.id) ? ' · From Anki log' : ''}</small></span></label>`;
    }).join('') + (matches.length > 100 ? '<p class="small muted empty">Showing 100 matches. Use search or select a section to narrow the list.</p>' :
      !matches.length ? '<p class="small muted empty">No matching cards.</p>' : '');
    updatePickerCount();
  }
  function updatePickerCount() {
    dialog.querySelector('#selection-count').textContent = pickerSelection.size + ' selected manually';
  }
  function importStatus(text) {
    const target = dialog.querySelector('#import-status');
    if (target) target.textContent = text;
    else say(text);
  }
  function acceptActivity(records, silent = false, desktop = false) {
    const result = D.mergeAnki(state, records);
    history = D.timeline(state);
    save();
    const latest = Object.keys(history).sort().at(-1);
    const dateTip = !history[current] && latest && latest < current ? ' Latest Anki activity: ' + dateLabel(latest) + '. Open it from Progress.' : '';
    if (!silent) {
      if (desktop) {
        importStatus(result.added ? 'Synced ' + result.added + ' new Anki answer' + (result.added === 1 ? '.' : 's.') + dateTip :
          (result.events ? 'Anki is up to date.' : 'Connected to Anki. This deck has no review history yet.') + dateTip);
      } else {
        importStatus(result.events ? result.added + ' new answer events added from ' + result.cards + ' cards.' + dateTip :
          result.cards + ' cards loaded. This export contains no review history. Select cards below or import with scheduling information.');
      }
    }
    if (dialog.open && dialog.querySelector('#picker-list')) drawPicker();
    if (result.added || !silent) render();
  }
  async function fromPackage(file) {
    if (location.protocol === 'file:') throw new Error('Open the local server or GitHub Pages version to import an Anki package.');
    const bytes = await file.arrayBuffer();
    const worker = new Worker('./anki-worker.js');
    try {
      return await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('The Anki import timed out. Try a smaller deck export.')), 35000);
        worker.onmessage = ({ data }) => {
          clearTimeout(timeout);
          if (data.error) reject(new Error(data.error));
          else resolve(data.records);
        };
        worker.onerror = () => {
          clearTimeout(timeout);
          reject(new Error('The Anki reader could not start. Reload the site and try again.'));
        };
        worker.postMessage(bytes, [bytes]);
      });
    } finally {
      worker.terminate();
    }
  }
  async function importFile(file) {
    if (!file) return;
    if (file.size > 64 * 1024 * 1024) { importStatus('Export just German A1 without media, then choose a file under 64 MB.'); return; }
    importStatus('Reading your export…');
    try {
      if (/\.(apkg|colpkg)$/i.test(file.name)) acceptActivity(await fromPackage(file));
      else if (/\.json$/i.test(file.name)) acceptActivity(JSON.parse(await file.text()));
      else {
        const { ids, unknown } = D.parseText(state, await file.text());
        if (!dialog.open || !dialog.querySelector('#picker-list')) return;
        for (const id of ids) pickerSelection.add(id);
        drawPicker();
        importStatus(ids.size + ' cards matched.' + (unknown ? ' ' + unknown + ' rows could not be matched.' : '') + ' Choose Use selected cards to save.');
      }
    } catch (error) { importStatus(error.message || 'The file could not be read.'); }
  }
  async function sync(silent = false) {
    if (!syncEnabled || syncBusy) return;
    syncBusy = true;
    updateSyncButtons();
    try {
      const reply = await fetch('./api/activity', { cache: 'no-store', headers: { 'X-Deutsch-Daily': 'sync' } });
      const data = await reply.json();
      if (!reply.ok) throw new Error(data.error || 'Desktop sync is not available.');
      acceptActivity(data, silent, true);
    } catch (error) {
      if (!silent) importStatus(error.message);
    } finally {
      syncBusy = false;
      updateSyncButtons();
    }
  }
  function updateSyncButtons() {
    document.querySelectorAll('[data-desktop-sync]').forEach(slot => {
      slot.hidden = !syncEnabled;
      const trigger = slot.querySelector('button');
      trigger.disabled = syncBusy;
      if (syncBusy) trigger.setAttribute('aria-busy', 'true');
      else trigger.removeAttribute('aria-busy');
    });
    root.querySelector('#hero-anki-import')?.classList.toggle('primary', !syncEnabled);
  }
  const speech = globalThis.DD_SPEECH;
  const voiceChoices = voices => [['', 'Automatic'], [speech.builtIn, 'Built-in German'], ...voices.map(item => [item.voiceURI, item.name])];
  const voiceInfo = voices => voices.length ? 'Choose a device voice or the built-in German voice.' : 'The built-in German voice is ready for playback.';
  function sayGerman(text, slow = false) {
    const status = dialog.open && dialog.querySelector('#speech-status');
    if (status) status.textContent = '';
    speech.play(text, { voice: state.settings.voice, rate: slow ? .72 : state.settings.rate }, message => {
      if (status?.isConnected) status.textContent = message;
      else say(message);
    });
  }
  function openWord(word) {
    const definitions = globalThis.DD_DICTIONARY.lookup(word, Object.values(state.extra));
    const items = [...new Map(definitions.map(item => [item.meaning, item])).values()];
    modal(word, `
      <div class="definition">${items.length ? items.map(item => '<p>' + esc(item.meaning) +
        (item.lemma ? ' <small class="muted">(possible base form: ' + esc(item.lemma) + ')</small>' : '') + '</p>').join('') :
        '<p>Use the dictionary for the possible meanings and base form of this word.</p>'}</div>
      <div class="actions">${audio(word, 'Play word')}${audio(word, 'Slow playback', true)}
      <a class="btn" href="https://en.wiktionary.org/wiki/${encodeURIComponent(word)}#German" target="_blank" rel="noopener">Dictionary entry</a></div>
      <p class="status small" id="speech-status" role="status"></p>`, 'dictionary');
    dialog.querySelector('h2').lang = 'de';
  }
  function openSettings() {
    const { goal, cutoff, voice, rate, auto, size, courseStart } = state.settings;
    const voices = speech.voices();
    modal('Study settings', `<form id="study-settings" class="stack">
      <div class="fields">
        <div><label class="field" for="goal">New cards per section</label><input id="goal" name="goal" type="number" min="1" max="100" value="${goal}" required></div>
        <div><label class="field" for="default-size">Daily sentence count</label><select id="default-size" name="size">${optionList([50, 60, 70].map(n => [n, n]), size)}</select></div>
      </div>
      <div><label class="field" for="course-start">Course start date</label><input id="course-start" name="courseStart" type="date" value="${courseStart}" required>
        <p class="muted small">This date is Week 1, Day 1. Moving it changes where the lessons appear on the calendar.</p></div>
      <div><label class="field" for="cutoff">Start a new Anki day (local hour)</label><input id="cutoff" name="cutoff" type="number" min="0" max="12" value="${cutoff}" required>
      <p class="muted small">Use the same rollover hour as Anki. For example, 4 means 04:00.</p></div>
      <div class="fields">
        <div><label class="field" for="german-voice">German voice</label><select name="voice" id="german-voice">${optionList(voiceChoices(voices), voice)}</select></div>
        <div><label class="field" for="speech-rate">Playback speed</label><select name="rate" id="speech-rate">${optionList([[.72, 'Slow'], [.92, 'Steady'], [1, 'Normal']], rate)}</select></div>
      </div>
      <p class="small muted" id="voice-info">${voiceInfo(voices)}</p>
      <div class="actions">${button('Test German voice', 'test-voice', 'soft', 'volume')}</div><div class="status small" id="speech-status" role="status"></div>
      ${syncEnabled ? '<label><input type="checkbox" name="auto"' + (auto ? ' checked' : '') + '> Detect new desktop Anki reviews while this page is open</label>' +
        '<p class="muted small">Install AnkiConnect for live sync while Anki is open. After syncing phone reviews into Anki Desktop, switch back to this tab.</p>' :
        '<p class="muted small">For automatic detection, run the local desktop helper with your Anki collection. File imports work on the hosted site.</p>'}
      <button type="submit" class="btn primary">${svg('check')} Save settings</button></form>`);
  }
  function download() {
    const blob = new Blob([JSON.stringify({ format: 'deutsch-daily-backup', version: 1, state }, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'deutsch-daily-progress-' + current + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  function openRestore() {
    modal('Restore a progress backup', '<p>Merge the study days, Anki activity and sessions from a Deutsch Daily backup. Existing entries are kept on duplicates.</p>' +
      '<input id="backup-file" type="file" aria-label="Progress backup" accept=".json,application/json"><p class="status small" id="restore-status" role="status"></p>');
  }
  async function restore(file) {
    const status = dialog.querySelector('#restore-status');
    if (!file || !status) return;
    try {
      if (file.size > 32 * 1024 * 1024) throw new Error('Choose a Deutsch Daily backup under 32 MB.');
      const value = JSON.parse(await file.text());
      if (value.format !== 'deutsch-daily-backup' || value.version !== 1 || value.state?.version !== 2 || !Array.isArray(value.state.sessions)) {
        throw new Error('Choose a backup created by Export progress.');
      }
      const incoming = saneState(value.state);
      const hadData = Object.keys(state.days).length || Object.keys(state.anki).length || state.sessions.length || Object.keys(state.drafts).length;
      const nextState = { ...state };
      for (const name of ['extra', 'notes', 'reviews', 'anki']) nextState[name] = { ...incoming[name], ...state[name] };
      nextState.days = { ...state.days };
      for (const [day, ids] of Object.entries(incoming.days)) {
        if (validDate(day) && Array.isArray(ids)) nextState.days[day] = [...new Set([...(nextState.days[day] ?? []), ...ids])];
      }
      const existingIds = new Set(state.sessions.map(item => item.id));
      const additions = incoming.sessions.filter(item => item && typeof item.id === 'string' &&
        validDate(item.date) && Number.isInteger(item.correct) && Number.isInteger(item.total) && !existingIds.has(item.id));
      nextState.sessions = [...state.sessions, ...additions];
      if (!hadData) {
        nextState.settings = { ...incoming.settings, courseStart: incoming.settings.courseStart || state.settings.courseStart };
        nextState.studyDate = incoming.studyDate;
      }
      nextState.drafts = { ...incoming.drafts, ...state.drafts };
      nextState.resumeKey ||= incoming.resumeKey;
      const newHistory = D.timeline(nextState);
      state = nextState;
      draft = state.drafts[state.resumeKey] ?? null;
      date = state.studyDate || date;
      history = newHistory;
      current = D.dayOf(Date.now(), state.settings.cutoff);
      save();
      status.textContent = 'Backup restored. ' + additions.length + ' sessions added.';
      render();
    } catch (error) { status.textContent = error.message || 'Could not restore this backup.'; }
  }
  function focusPanel(selector) {
    const panel = root.querySelector(selector);
    panel?.scrollIntoView({ block: 'start' });
    panel?.focus({ preventScroll: true });
  }
  function selectDay(day, focus = 'revision') {
    if (!validDate(day)) return;
    date = day;
    state.studyDate = day;
    revision.reset();
    save();
    if (location.hash === '#today' || !location.hash) render();
    else go('today');
    if (focus === 'revision') focusPanel('#revision');
    else root.querySelector(focus)?.focus();
  }
  function resume(slot) {
    const saved = state.drafts[slot];
    if (!saved) return;
    draft = saved;
    if (slot !== 'retry' && (!saved.weekStart || saved.weekStart !== calendarWeek().first)) {
      date = saved.date;
      state.studyDate = date;
    }
    orderIndexes = draft.order ?? [];
    persistDraft();
    if (dialog.open) dialog.close();
    go('quiz');
  }
  document.addEventListener('click', event => {
    const control = event.target.closest('[data-action]');
    if (!control) return;
    const { action, value } = control.dataset;
    switch (action) {
      case 'picker': openPicker(); break;
      case 'close': dialog.close(); break;
      case 'settings': openSettings(); break;
      case 'section':
        revision.selectSection(Number(value));
        focusPanel('#revision');
        break;
      case 'audio': sayGerman(value); break;
      case 'slow': sayGerman(value, true); break;
      case 'test-voice': {
        const before = state.settings;
        state.settings = D.settingsFrom({ ...before, voice: dialog.querySelector('#german-voice').value, rate: dialog.querySelector('#speech-rate').value });
        sayGerman('Guten Tag! Wie geht es Ihnen?');
        state.settings = before;
        break;
      }
      case 'word': openWord(value); break;
      case 'setup': openSetup(); break;
      case 'weekly': openSetup('weekly'); break;
      case 'resume': resume(value || slotFor('daily')); break;
      case 'leave': go('today'); break;
      case 'progress': go('progress'); break;
      case 'view-day': selectDay(value); break;
      case 'revision-calendar': focusPanel('#study-calendar'); break;
      case 'guide-day': selectDay(value, '#calendar-week'); break;
      case 'change-week': selectDay(value, '#calendar-week'); break;
      case 'calendar-today': selectDay(current); break;
      case 'retry':
        if (state.drafts.retry) resume('retry');
        else start({ size: 70, retry: true });
        break;
      case 'continue':
        draft.pause = false; persistDraft(); render(); root.querySelector('#answer')?.focus(); break;
      case 'reveal': grade(root.querySelector('#answer')?.value.trim() ?? '', true); break;
      case 'mark':
        draft.feedback.correct = true; persistDraft(); render(); root.querySelector('#feedback')?.focus(); break;
      case 'rate':
        draft.feedback.rating = value;
        persistDraft(); render();
        root.querySelector('[data-action="rate"][data-value="' + value + '"]')?.focus();
        break;
      case 'next':
        if (draft.feedback.rating === 'hard') {
          const related = D.insertRelated(draft, draft.questions[draft.index], state);
          if (related) say('A related sentence is coming up.');
        }
        next(); break;
      case 'letter': {
        const answer = root.querySelector('#answer');
        answer.setRangeText(value, answer.selectionStart, answer.selectionEnd, 'end');
        draft.input = answer.value;
        persistDraft();
        answer.focus();
        break;
      }
      case 'piece': {
        orderIndexes.push(Number(value));
        draft.order = orderIndexes;
        const studentWords = D.tokens(draft.questions[draft.index].pair.de);
        draft.input = orderIndexes.map(index => studentWords[index]).join(' ');
        persistDraft(); render();
        root.querySelector('.letters button:not(:disabled)')?.focus();
        break;
      }
      case 'clear-order':
        orderIndexes = []; draft.order = []; draft.input = ''; persistDraft(); render(); root.querySelector('#answer')?.focus(); break;
      case 'save-note':
        state.notes[date] = root.querySelector('#notes').value;
        save(); say('Notes saved for ' + dateLabel(date) + '.'); break;
      case 'clear-pick': pickerSelection.clear(); drawPicker(); break;
      case 'save-pick':
        if (pickerSelection.size) state.days[pickerDate] = [...pickerSelection];
        else delete state.days[pickerDate];
        save();
        dialog.close();
        selectDay(pickerDate);
        say(pickerSelection.size ? pickerSelection.size + ' cards saved for ' + dateLabel(pickerDate) + '.' : 'Manual selection cleared.');
        break;
      case 'sync-now': void sync(); break;
      case 'backup': download(); break;
      case 'restore-open': openRestore(); break;
    }
  });
  document.addEventListener('submit', event => {
    const form = event.target;
    if (!['answer-form', 'quiz-setup', 'study-settings', 'calendar-date-form'].includes(form.id)) return;
    event.preventDefault();
    if (form.id === 'calendar-date-form') {
      const value = new FormData(form).get('date');
      if (validDate(value)) selectDay(value);
    } else if (form.id === 'answer-form') {
      const answer = form.querySelector('#answer').value.trim();
      if (answer) grade(answer);
      else say('Enter your answer or choose Reveal answer.');
    } else if (form.id === 'quiz-setup') {
      const settings = Object.fromEntries(new FormData(form));
      mode = settings.direction ?? 'mixed';
      format = settings.format;
      start({ size: Number(settings.size), direction: mode, format, retry: form.dataset.type === 'retry', weekly: form.dataset.type === 'weekly' });
    } else {
      const settings = Object.fromEntries(new FormData(form));
      const updatedSettings = D.settingsFrom({ ...settings, auto: settings.auto === 'on' });
      updatedSettings.courseStart ||= state.settings.courseStart;
      state.settings = updatedSettings;
      const todayBefore = current;
      current = D.dayOf(Date.now(), state.settings.cutoff);
      if (date === todayBefore) {
        date = current;
        if (state.studyDate) state.studyDate = date;
      }
      history = D.timeline(state);
      save(); dialog.close(); render(); say('Study settings saved.');
      if (state.settings.auto) void sync(true);
    }
  });
  document.addEventListener('input', event => {
    const input = event.target;
    if (input.id === 'card-search') drawPicker();
    if (input.id === 'answer' && draft && !draft.feedback) {
      draft.input = input.value;
      persistDraft();
    }
  });
  document.addEventListener('change', event => {
    const input = event.target;
    if (input.name === 'card') {
      if (input.checked) pickerSelection.add(input.value);
      else pickerSelection.delete(input.value);
      updatePickerCount();
    }
    if (input.id === 'picker-section') drawPicker();
    if (input.id === 'picker-date' && validDate(input.value)) {
      pickerDate = input.value;
      pickerSelection = new Set(state.days[pickerDate] ?? []);
      drawPicker();
    }
    if (input.id === 'anki-file' && input.files[0]) {
      const file = input.files[0];
      input.value = '';
      input.disabled = true;
      void importFile(file).finally(() => { input.disabled = false; });
    }
    if (input.id === 'backup-file') void restore(input.files[0]);
    if (input.id === 'archive-day') selectDay(input.value);
    if (input.id === 'calendar-week') selectDay(input.value, '#calendar-week');
    if (input.id === 'learn-format') dialog.querySelector('#direction').disabled = input.value !== 'translate';
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    const updated = D.dayOf(Date.now(), state.settings.cutoff);
    if (updated !== current) {
      if (date === current) {
        date = updated;
        if (state.studyDate) {
          state.studyDate = updated;
          save();
        }
      }
      current = updated;
      if (!dialog.open) render();
    }
    if (state.settings.auto) void sync(true);
  });
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); root.focus({ preventScroll: true }); });
  window.speechSynthesis?.addEventListener('voiceschanged', () => {
    const select = dialog.querySelector('#german-voice');
    if (!select) return;
    const voices = speech.voices();
    select.innerHTML = optionList(voiceChoices(voices), select.value);
    dialog.querySelector('#voice-info').textContent = voiceInfo(voices);
  });
  orderIndexes = draft?.order ?? [];
  if ((location.hash === '#quiz' && !draft) || location.hash === '#results') window.history.replaceState(null, '', '#today');
  if (initializeCourse) save();
  render();
  if (local) {
    fetch('./api/status', { cache: 'no-store', headers: { 'X-Deutsch-Daily': 'sync' } })
      .then(response => response.ok ? response.json() : null).then(value => {
        syncEnabled = value?.desktop === true;
        updateSyncButtons();
        if (syncEnabled && state.settings.auto) void sync(true);
      }).catch(() => {});
    setInterval(() => { if (state.settings.auto && !document.hidden) void sync(true); }, 45000);
  }
})();
