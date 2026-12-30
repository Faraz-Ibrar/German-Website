/* Tests for the standalone review session page (docs/session.html +
 * docs/session.js) and its link from the setup page.
 * Run: node tools/test-session.mjs */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const srs = require('../docs/srs-core.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log('ok -', name);
}

/* Load session.js with no #session-root: it must export its helpers
 * and stop before touching localStorage/location. */
const sessionSrc = readFileSync(new URL('../docs/session.js', import.meta.url), 'utf8');
const sandbox = {
  window: {},
  document: { querySelector: () => null, addEventListener: () => {} },
  console
};
vm.runInNewContext(sessionSrc, sandbox);
const session = sandbox.window.DD_SESSION;
assert.ok(session, 'session.js exports DD_SESSION helpers');

check('grading buttons are exactly Super hard, Repeat, 1/2/4/6/8 days', () => {
  assert.deepEqual([...session.GRADE_DAYS], [1, 2, 4, 6, 8]);
  const html = session.gradeButtonsHtml(4);
  const buttons = html.match(/<button[^>]*data-choice=/g) || [];
  assert.equal(buttons.length, 7);
  for (const label of ['Super hard', 'Repeat', '1 day', '2 days', '4 days', '6 days', '8 days']) {
    assert.ok(html.includes(label), 'missing button: ' + label);
  }
  for (const gone of ['3 days', '5 days', '7 days']) {
    assert.ok(!html.includes(gone), 'removed button still present: ' + gone);
  }
});

check('no key labels on grading buttons', () => {
  const html = session.gradeButtonsHtml(8);
  assert.ok(!/key/i.test(html), 'button HTML must not mention keys');
  assert.ok(html.includes('after 2 cards'), 'Super hard hint kept');
  assert.ok(html.includes('after 8 cards'), 'Repeat hint updates with spacing');
});

check('queue builds only from the saved topic selection', () => {
  const entries = [
    { german: 'der Hund', english: 'dog', category: 'Nouns', topics: ['Animals'] },
    { german: 'die Katze', english: 'cat', category: 'Nouns', topics: ['Animals'] },
    { german: 'das Brot', english: 'bread', category: 'Nouns', topics: ['Food'] }
  ];
  const pool = session.selectedEntries(entries, ['Animals']);
  assert.equal(pool.length, 2);
  const queue = srs.buildQueue(pool, {}, { size: 20, random: () => 0.5 });
  assert.equal(queue.length, 2);
  assert.ok(queue.every(e => e.topics.includes('Animals')));
});

check('grading "4 days" schedules due exactly 4 days out', () => {
  const now = new Date(2026, 11, 30, 12, 0, 0).getTime();
  const graded = srs.scheduleDays(srs.newCard(), 4, now);
  assert.equal(graded.interval, 4);
  assert.equal(graded.due, srs.dayStart(now) + 4 * srs.DAY);
});

check('session.html is a clean standalone page (no header/nav/footer/setup)', () => {
  const html = readFileSync(new URL('../docs/session.html', import.meta.url), 'utf8');
  assert.ok(!/<header|<nav|<footer/.test(html), 'session page must have no site chrome');
  assert.ok(html.includes('id="session-root"'));
  assert.ok(html.includes('session.js?v='), 'session.js cache-busted');
  assert.ok(html.includes('styles.css?v=') && html.includes('theme.js?v='));
});

check('review.html is setup-only and Start navigates to session.html', () => {
  const html = readFileSync(new URL('../docs/review.html', import.meta.url), 'utf8');
  const js = readFileSync(new URL('../docs/review.js', import.meta.url), 'utf8');
  assert.ok(html.includes('review.js?v='), 'review.js cache-busted');
  assert.ok(html.includes('styles.css?v=') && html.includes('theme.js?v='));
  assert.ok(js.includes("location.href = './session.html'"));
  assert.ok(!js.includes('session-active'), 'old same-page focus mode removed');
  assert.ok(!/1–8|key \$\{/.test(html + js), 'no 1-8 range or key labels left');
});

check('all pages cache-bust styles.css and theme.js', () => {
  for (const page of ['index.html', 'vocabulary.html', 'forms.html', 'review.html', 'session.html']) {
    const html = readFileSync(new URL('../docs/' + page, import.meta.url), 'utf8');
    assert.ok(html.includes('styles.css?v='), page + ' styles.css not cache-busted');
    assert.ok(html.includes('theme.js?v='), page + ' theme.js not cache-busted');
  }
});

console.log(`\n${passed} session checks passed`);
