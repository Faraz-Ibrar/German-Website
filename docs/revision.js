(function () {
  'use strict';
  const D = globalThis.DD;
  const pageSize = 6;
  const sampleIds = new Set([3, 9, 11, 13, 15, 19, 23, 25, 100, 364, 366, 368, 374, 376, 386, 410,
    493, 495, 503, 509, 511, 513, 540, 623, 625, 639, 642, 644, 687, 689, 691, 692, 694, 700, 914, 918, 926, 929, 933, 934]);
  const samples = D.cards.filter(card => sampleIds.has(card.legacy));
  const cardStatus = { new: 'New in Anki', review: 'Reviewed in Anki', manual: 'Selected card' };
  const sourceLabel = { lesson: 'Lesson material', general: 'General A1' };

  function createRevision({ root, button, pill, words, audio, svg, esc, dateLabel, say }) {
    let view, context = '';
    let section = -1, expanded = false, sampleDeck = false, studiedOnly = false;
    const revealed = new Set();

    function reset() {
      section = -1;
      expanded = false;
      sampleDeck = false;
      studiedOnly = false;
      revealed.clear();
    }

    function cardsInSection() {
      const cards = sampleDeck ? samples : studiedOnly ? view.studied : view.cards;
      return section < 0 ? D.pickSections(cards) : cards.filter(card => card.section === section);
    }

    function table(cards) {
      if (!cards.length) return '<p class="empty">No cards in this section for the selected day. Choose another section or add Anki cards.</p>';
      return `<table class="revision-table" aria-label="Revision cards">
        <thead><tr><th scope="col">English</th><th scope="col">German</th><th scope="col">Sound</th></tr></thead>
        <tbody>${cards.map((card, index) => {
          const item = D.display(card);
          const translation = item.german && item.title === item.german;
          const prompt = translation ? item.meaning : item.title;
          const example = !translation && card.example?.en;
          const explanation = !translation && item.meaning !== item.german ? item.meaning : '';
          const open = revealed.has(card.id);
          const title = esc(prompt);
          const showDetail = !sampleDeck && (expanded || card.revisionSource);
          const detail = showDetail ? [card.detail, card.source].filter(Boolean).join(' · ') : '';
          const provenance = cardStatus[card.status] || (view.source === 'anki' && !sampleDeck ? sourceLabel[card.revisionSource] : '');
          return `<tr>
            <th scope="row">
              <span>${title}</span>
              ${example && example !== prompt ? '<small class="revision-note">' + esc(example) + '</small>' : ''}
              ${provenance ? '<small class="revision-note">' + provenance + '</small>' : ''}
            </th>
            <td>
              <div class="revision-disclosure">
                <button type="button" class="icon-btn revision-eye" data-action="revision-eye" data-value="${esc(card.id)}"
                  aria-controls="revision-answer-${index}" aria-expanded="${open}" aria-label="${open ? 'Hide' : 'Reveal'} answer for ${title}"
                  title="${open ? 'Hide' : 'Reveal'} answer">${svg(open ? 'eyeOff' : 'eye')}</button>
                <div id="revision-answer-${index}" class="revision-answer"${open ? '' : ' hidden'}>
                  ${item.german ? '<div lang="de">' + words(item.german) + '</div>' : ''}
                  ${explanation ? '<small class="revision-note">' + esc(explanation) + '</small>' : ''}
                  ${detail ? '<small class="revision-note">' + esc(detail) + '</small>' : ''}
                </div>
              </div>
            </td>
            <td class="revision-audio">${item.german ? audio(item.german, 'Play German pronunciation for ' + prompt, false, true) : '—'}</td>
          </tr>`;
        }).join('')}</tbody>
      </table>`;
    }

    function content() {
      const shown = cardsInSection();
      const visible = expanded ? shown : shown.slice(0, pageSize);
      const { date, source, lesson, slot, hasDraft } = view;
      const label = sampleDeck ? 'Sample deck' : { anki: 'Anki activity', plan: 'A1 study plan', general: 'General A1' }[source];
      const description = sampleDeck ? 'Browse sample cards from the German A1 deck.' : source === 'anki' ?
        studiedOnly ? 'Review the Anki cards recorded or selected for this date.' :
          'Review your Anki cards and additional vocabulary for this date. Sentences are in Grammar.' :
        lesson ? lesson.title + '. Review individual words and forms, then try the sentences in Grammar.' :
          'Review general A1 vocabulary and forms. Choose Grammar for sentence practice.';
      return `
        <div class="revision-heading">
          <div class="spread"><div class="revision-date" id="rev-date">${svg('calendar')}${dateLabel(date, true)}</div>${pill(label, sampleDeck)}</div>
          <h2 id="rev-title">Revision preview</h2><p>${esc(description)}</p>
        </div>
        <div class="revision-navigation" role="group" aria-label="Revision dates">
          ${button('Previous day', 'view-day', '', '', D.shift(date, -1))}
          ${button('Calendar', 'revision-calendar', 'link')}
          ${button('Next day', 'view-day', '', '', D.shift(date, 1))}
        </div>
        ${view.studied.length && view.studied.length < view.cards.length ? `<div class="seg revision-scope" role="group" aria-label="Revision card sources">
          ${button('Day review', 'revision-scope', '', '', 'all', 'aria-pressed="' + !studiedOnly + '"')}
          ${button('My Anki cards', 'revision-scope', '', '', 'anki', 'aria-pressed="' + studiedOnly + '"')}
        </div>` : ''}
        <div class="revision-tools"><div class="seg" role="group" aria-label="Filter revision cards">
          ${['All cards', ...D.labels].map((name, i) => button(name, 'revision-filter', '', '', i - 1,
            'aria-pressed="' + (section === i - 1) + '"')).join('')}
        </div>
        ${shown.length ? `<div class="actions revision-controls" role="group" aria-label="Show or hide answers">
          ${button('Reveal all', 'revision-reveal', 'soft', 'eye')}${button('Hide all', 'revision-hide', '', 'eyeOff')}
        </div>` : ''}</div>
        ${table(visible)}
        <div class="spread line-top">
          <span class="muted small">${shown.length ? 'Showing ' + visible.length + ' of ' + shown.length : '0 cards'}</span>
          <div class="actions">
            ${source !== 'anki' ? button(sampleDeck ? 'Back to day cards' : 'Browse sample deck', 'revision-samples', 'link') : ''}
            ${shown.length > pageSize ? button(expanded ? 'Show fewer' : 'Show all cards', 'revision-expand') : ''}
          </div>
        </div>
        <div class="actions revision-start">
          ${button(hasDraft ? 'Resume daily practice' : 'Start daily practice', hasDraft ? 'resume' : 'setup', 'primary', 'play', slot)}
          ${source !== 'anki' ? button('Add cards for this date', 'picker', 'link') : ''}
        </div>`;
    }

    function render({ date, active, week, slot, hasDraft }) {
      const lesson = week.lessons[week.day];
      const source = active.cards.length ? 'anki' : lesson ? 'plan' : 'general';
      const nextContext = [date, source, lesson?.title].join('|');
      if (nextContext !== context) reset();
      context = nextContext;
      const cards = active.cards.concat(globalThis.DDRevisionData.forDay({ week: week.index, day: week.day }, date, active.cards));
      view = { date, cards, studied: active.cards, source, lesson, slot, hasDraft };
      return '<section class="panel pad stack revision" id="revision" tabindex="-1" aria-labelledby="rev-title rev-date">' + content() + '</section>';
    }

    function selectSection(value) {
      section = value;
      expanded = false;
      refresh();
    }

    function refresh(selector) {
      const panel = root.querySelector('#revision');
      if (!panel) return;
      panel.innerHTML = content();
      if (selector) panel.querySelector(selector)?.focus({ preventScroll: true });
    }

    function updateEye(control) {
      const open = revealed.has(control.dataset.value);
      const action = open ? 'Hide' : 'Reveal';
      control.setAttribute('aria-expanded', String(open));
      control.setAttribute('aria-label', action + ' answer for ' + control.closest('tr').querySelector('th > span').textContent);
      control.title = action + ' answer';
      control.innerHTML = svg(open ? 'eyeOff' : 'eye');
      root.querySelector('#' + control.getAttribute('aria-controls')).hidden = !open;
    }

    root.addEventListener('click', event => {
      const control = event.target.closest('#revision button[data-action]');
      if (!control) return;
      const { action, value } = control.dataset;
      switch (action) {
        case 'revision-filter':
          section = Number(value);
          expanded = false;
          refresh('[data-action="revision-filter"][aria-pressed="true"]');
          break;
        case 'revision-scope':
          studiedOnly = value === 'anki';
          section = -1;
          expanded = false;
          revealed.clear();
          refresh('[data-action="revision-scope"][aria-pressed="true"]');
          break;
        case 'revision-expand':
          expanded = !expanded;
          refresh('[data-action="revision-expand"]');
          break;
        case 'revision-samples': {
          const nextSample = !sampleDeck;
          reset();
          sampleDeck = nextSample;
          refresh('[data-action="revision-samples"]');
          break;
        }
        case 'revision-eye':
          if (revealed.has(value)) revealed.delete(value);
          else revealed.add(value);
          updateEye(control);
          break;
        case 'revision-reveal':
        case 'revision-hide': {
          const show = action === 'revision-reveal';
          for (const card of cardsInSection()) {
            if (show) revealed.add(card.id);
            else revealed.delete(card.id);
          }
          root.querySelectorAll('.revision-eye').forEach(updateEye);
          say(show ? 'All answers in this view revealed.' : 'All answers in this view hidden.');
          break;
        }
      }
    });
    return { render, reset, selectSection, get section() { return section; } };
  }

  globalThis.DDRevision = { create: createRevision };
})();
