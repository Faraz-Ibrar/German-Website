/* Lists overview: preset + custom lists with counts, create list. */
(() => {
  'use strict';
  const core = window.DD_LISTS_CORE, L = window.DD_LISTS;
  const grid = document.querySelector('#lists-grid');
  const status = document.querySelector('#lists-status');
  const esc = v => String(v ?? '').replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let chosenColor = core.COLORS[3];
  const colorsBox = document.querySelector('#lists-new-colors');
  function renderColors() {
    colorsBox.innerHTML = core.COLORS.map(c =>
      `<button type="button" class="lists-color${c === chosenColor ? ' is-chosen' : ''}" data-color="${c}" style="background:${c}" aria-label="Colour ${c}" aria-pressed="${c === chosenColor}"></button>`).join('');
  }
  colorsBox.addEventListener('click', e => {
    const b = e.target.closest('[data-color]'); if (!b) return;
    chosenColor = b.dataset.color; renderColors();
  });
  function render() {
    grid.innerHTML = L.visibleLists().map(l => {
      const n = L.count(l.id);
      return `<article class="lists-card" style="--list-color:${esc(l.color)}">
        <h2><span class="lists-dot" style="background:${esc(l.color)}"></span>${l.id === 'difficult' ? '★ ' : ''}${esc(l.name)}</h2>
        <p class="muted">${n} ${n === 1 ? 'word' : 'words'}${l.preset ? ' · preset' : ' · your list'}</p>
        <div class="actions">
          <a class="btn" href="./list.html?id=${encodeURIComponent(l.id)}">Open</a>
          <a class="btn primary${n ? '' : ' is-disabled'}" ${n ? '' : 'aria-disabled="true"'} href="./session.html?source=list&id=${encodeURIComponent(l.id)}">Practice</a>
        </div></article>`;
    }).join('');
  }
  document.querySelector('#lists-create').addEventListener('submit', e => {
    e.preventDefault();
    const input = document.querySelector('#lists-new-name');
    const name = input.value.trim(); if (!name) { status.textContent = 'Give the list a name first.'; return; }
    const made = core.createList(L.load(), name, chosenColor);
    if (made.id) { L.save(made.store); input.value = ''; status.textContent = `List “${name}” created. Add words with the ☰ button next to any word.`; }
    render();
  });
  document.addEventListener('dd-lists-changed', render);
  document.addEventListener('dd-difficult-changed', render);
  renderColors(); render();
  window.DD_LISTS_SYNC && window.DD_LISTS_SYNC.start();
})();
