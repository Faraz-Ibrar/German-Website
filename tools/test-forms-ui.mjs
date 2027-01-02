/* Smoke tests for the forms page UI (docs/forms.js rendering):
   desktop table columns, mobile expandable cards, toggle behaviour,
   cache-busting. Run: node tools/test-forms-ui.mjs */
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const germanForms = require('../docs/german-forms.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log('ok -', name);
}

/* ---- Minimal DOM stub sufficient for forms.js ---- */
class El {
  constructor() {
    this.value = '';
    this.textContent = '';
    this.innerHTML = '';
    this.href = '';
    this.disabled = false;
    this.open = false;
    this.options = [{ value: 'All' }];
    this.attrs = {};
    this.listeners = {};
  }
  add(option) { this.options.push(option); }
  setAttribute(name, value) { this.attrs[name] = value; }
  getAttribute(name) { return this.attrs[name]; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  querySelector() { return null; }
  contains() { return true; }
  focus() {}
}
class OptionStub {
  constructor(text, value) { this.text = text; this.value = value; }
}

const els = {};
for (const sel of ['#forms-topic', '#forms-search', '#forms-table', '#forms-count',
  '#forms-status', '#forms-back', '#forms-title', '#tab-verbs', '#tab-adjectives',
  '#forms-expand', '#forms-expand-dialog', '#forms-expand-body',
  '#forms-expand-title', '#forms-expand-close', '#forms-fullscreen']) {
  els[sel] = new El();
}
els['#forms-topic'].value = 'All';
els['#forms-search'].value = '';

const entries = [
  { german: 'ausziehen', english: 'move out', category: 'Verbs', topics: ['Home & household'] },
  { german: 'waschen', english: 'wash', category: 'Verbs', topics: ['Home & household'] },
  { german: 'wohnen', english: 'live / reside', category: 'Verbs', topics: ['Home & household'] },
  { german: 'gut', english: 'good', category: 'Adjectives', topics: ['Home & household'] },
  { german: 'klein', english: 'small', category: 'Adjectives', topics: ['Home & household'] }
];

let documentClick = null;
const sandbox = {
  console,
  URL,
  URLSearchParams,
  Option: OptionStub,
  location: { search: '?topic=Home%20%26%20household', href: 'https://example.test/forms.html?topic=Home%20%26%20household' },
  history: { replaceState() {} },
  document: {
    querySelector: sel => els[sel],
    addEventListener: (name, fn) => { if (name === 'click') documentClick = fn; },
    createComment: () => ({})
  }
};
sandbox.window = {
  DD_VOCAB_ENTRIES: entries,
  DD_FORMS: germanForms,
  DD_VOCAB_TOPIC_NAMES: ['Home & household'],
  DD_SPEECH: { play() {} },
  DD_LISTS: { buttonHtml: e => `<button data-lists-open="${e.german}|${e.english}">lists</button>` },
  DD_DIFFICULT: { starHtml: e => `<button data-difficult-toggle="${e.german}|${e.english}" aria-pressed="false">star</button>` }
};
vm.createContext(sandbox);
vm.runInContext(readFileSync(new URL('../docs/forms.js', import.meta.url), 'utf8'), sandbox);

const html = () => els['#forms-table'].innerHTML;

check('header shows topic title and count subtitle', () => {
  assert.equal(els['#forms-title'].textContent, 'Home & household');
  assert.equal(els['#forms-count'].textContent, '3 verbs');
});

check('desktop table columns match reference order plus Perfekt', () => {
  const heads = [...html().matchAll(/<th scope="col">([^<]+)<\/th>/g)].map(m => m[1]);
  const cols = ['Verb', 'ich', 'du', 'er / sie / es', 'ihr', 'wir / sie / Sie', 'Perfekt'];
  assert.deepEqual(heads, [...cols, ...cols]); // header row in EACH panel
  // Irregular and Regular are separate rounded panels, mint title inside top
  const panels = [...html().matchAll(/<section class="forms-section-panel"[^>]*><h2 class="forms-section-title">([^<]+)<\/h2>/g)].map(m => m[1]);
  assert.deepEqual(panels, ['Irregular verbs (2)', 'Regular verbs (1)']);
  assert.equal((html().match(/class="forms-scroll"/g) || []).length, 2);
  assert.match(html(), /ziehe <strong class="sep-prefix">aus<\/strong>/);
  // Perfekt: mint bold auxiliary + bold participle
  assert.match(html(), /<strong class="forms-perfekt-aux">ist<\/strong> <strong class="forms-perfekt-part">ausgezogen<\/strong>/);
  assert.match(html(), /<strong class="forms-perfekt-aux">hat<\/strong> <strong class="forms-perfekt-part">gewohnt<\/strong>/);
  assert.doesNotMatch(html(), /forms-badge/);
});

check('star toggle + Perfekt speaker in desktop and mobile markup', () => {
  const html = els['#forms-table'].innerHTML;
  assert.ok(html.includes('data-difficult-toggle="ausziehen|move out"'), 'star present');
  assert.ok(html.includes('data-sound="ist ausgezogen"'), 'Perfekt speaker speaks Perfekt form');
  assert.ok(html.includes('Play Perfekt pronunciation: ist ausgezogen'));
});
check('mobile cards: sections, ich preview, grid labels, Perfekt', () => {
  assert.match(html(), /forms-mobile-section"><h2>Irregular verbs \(2\)<\/h2><span>ich<\/span>/);
  assert.match(html(), /forms-mobile-section"><h2>Regular verbs \(1\)<\/h2>/);
  for (const label of ['ich', 'wir', 'du', 'ihr', 'er/sie/es', 'sie/Sie']) {
    assert.match(html(), new RegExp(`forms-grid-label">${label.replace('/', '\\/')}<`), label);
  }
  assert.match(html(), /form-card-perfekt"><span>Perfekt<\/span><span class="form-card-perfekt-value" lang="de" translate="no"><strong class="forms-perfekt-aux">ist<\/strong> <strong class="forms-perfekt-part">ausgezogen<\/strong><button[^>]*data-sound="ist ausgezogen"/);
  assert.match(html(), /form-card-preview" lang="de" translate="no">ziehe <strong class="sep-prefix">aus<\/strong>/);
});

check('first card expanded by default, others collapsed', () => {
  const toggles = [...html().matchAll(/aria-expanded="(true|false)"/g)].map(m => m[1]);
  assert.deepEqual(toggles, ['true', 'false', 'false']);
  assert.match(html(), /<article class="form-card is-open">/);
  assert.match(html(), /aria-controls="forms-panel-verbs-0"/);
  assert.match(html(), /id="forms-panel-verbs-0"/);
});

check('card toggle flips aria-expanded and is-open via delegation', () => {
  const classes = new Set();
  const card = { classList: { toggle: name => {
    if (classes.has(name)) { classes.delete(name); return false; }
    classes.add(name); return true;
  } } };
  const toggle = new El();
  toggle.setAttribute('aria-expanded', 'false');
  toggle.closest = sel => (sel === '.form-card' ? card : null);
  const event = { target: { closest: sel => (sel === '.form-card-toggle' ? toggle : null) } };
  documentClick(event);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  assert.ok(classes.has('is-open'));
  documentClick(event);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.ok(!classes.has('is-open'));
});

check('adjectives: desktop columns and mobile Komparativ cards', () => {
  els['#tab-adjectives'].listeners.click();
  const heads = [...html().matchAll(/<th scope="col">([^<]+)<\/th>/g)].map(m => m[1]);
  assert.deepEqual(heads, ['Adjective', 'Komparativ', 'Superlativ', 'Adjective', 'Komparativ', 'Superlativ']);
  const panels = [...html().matchAll(/forms-section-title">([^<]+)</g)].map(m => m[1]);
  assert.deepEqual(panels, ['Irregular adjectives (1)', 'Regular adjectives (1)']);
  assert.match(html(), /<span>Komparativ<\/span>/);
  assert.match(html(), /forms-grid-label">Komparativ</);
  assert.match(html(), /forms-grid-label">Superlativ</);
  assert.match(html(), /besser/);
  assert.equal(els['#forms-count'].textContent, '2 adjectives');
});

check('cache-busting v=20270101a on forms assets and all pages', () => {
  for (const page of ['forms', 'index', 'vocabulary', 'review', 'session']) {
    const src = readFileSync(new URL(`../docs/${page}.html`, import.meta.url), 'utf8');
    assert.match(src, /styles\.css\?v=20270102a/, page + ' styles');
    assert.match(src, /theme\.js\?v=20270101a/, page + ' theme');
    assert.doesNotMatch(src, /20261230/, page + ' no stale version');
  }
  const formsHtml = readFileSync(new URL('../docs/forms.html', import.meta.url), 'utf8');
  assert.match(formsHtml, /forms\.js\?v=20270102a/);
});

check('responsive split at 900px in CSS', () => {
  const css = readFileSync(new URL('../docs/styles.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(max-width: 899px\)/);
  assert.match(css, /\.forms-mobile \{ display: none; \}/);
  assert.match(css, /\.forms-desktop \{ display: none; \}/);
  assert.match(css, /\.form-card-panel \{[^}]*grid-template-rows: 0fr/);
  assert.match(css, /\.form-card\.is-open \.form-card-panel \{\s*grid-template-rows: 1fr/);
});

check('full-width page, single vertical scroll, no inner scroller', () => {
  const css = readFileSync(new URL('../docs/styles.css', import.meta.url), 'utf8');
  // Forms page takes the whole screen width
  assert.match(css, /body\.forms-page \.wrap \{[^}]*width: 100%; max-width: none;/);
  assert.match(css, /body\.forms-page \.wrap \{[^}]*padding-inline: clamp\(16px, 3vw, 40px\);/);
  assert.match(css, /\.forms-section-panel \{[^}]*width: 100%;/);
  // No inner vertical scroller on the table wrapper anywhere in the file
  for (const rule of css.matchAll(/\.forms-scroll[^{]*\{([^}]*)\}/g)) {
    assert.doesNotMatch(rule[1], /max-height:\s+(?!none\b)/, 'forms-scroll max-height: ' + rule[1]);
    assert.doesNotMatch(rule[1], /overflow:\s*auto/, 'forms-scroll overflow auto');
    assert.doesNotMatch(rule[1], /overflow-y:\s*auto/, 'forms-scroll overflow-y auto');
    assert.doesNotMatch(rule[1], /height:\s*100%/, 'forms-scroll fixed height');
  }
  assert.match(css, /\.forms-scroll \{[^}]*overflow-x: auto; overflow-y: hidden;/);
  // Only the expand dialog body scrolls vertically (single scroll there)
  assert.match(css, /\.forms-expand-body \{[^}]*overflow-y: auto;/);
  // Perfekt auxiliary mint, participle bold
  assert.match(css, /\.forms-perfekt-aux \{ color: var\(--f-mint-text\); font-weight: 750; \}/);
});

check('compact fixed column proportions + notranslate German', () => {
  const css = readFileSync(new URL('../docs/styles.css', import.meta.url), 'utf8');
  assert.match(css, /\.forms-table \{ table-layout: fixed; width: 100%; \}/);
  for (const [n, w] of [[1,22],[2,13],[3,13],[4,13],[5,13],[6,14],[7,12]]) {
    assert.match(css, new RegExp(`\\.forms-table thead th:nth-child\\(${n}\\) \\{ width: ${w}%;`), 'col ' + n);
  }
  assert.match(css, /\.forms-table-adjectives thead th:nth-child\(1\) \{ width: 40%; \}/);
  assert.match(css, /\.forms-table tbody :is\(th, td\) \{ padding: 10px 14px; \}/);
  assert.match(css, /\.forms-sound \{ width: 36px; height: 36px; \}/);
  // German never auto-translated by Chrome; English meanings stay translatable
  assert.match(html(), /class="forms-results" translate="no"/);
  assert.match(html(), /<td lang="de" translate="no">/);
  assert.match(html(), /<strong lang="de" translate="no">gut<\/strong>/);
  assert.match(html(), /class="forms-english" translate="yes">good<\/small>/);
  const formsHtml = readFileSync(new URL('../docs/forms.html', import.meta.url), 'utf8');
  assert.match(formsHtml, /<meta name="google" content="notranslate">/);
  const sessionJs = readFileSync(new URL('../docs/session.js', import.meta.url), 'utf8');
  assert.match(sessionJs, /lang="de" translate="no"/);
});

console.log(`\n${passed}/11 forms UI checks passed`);
