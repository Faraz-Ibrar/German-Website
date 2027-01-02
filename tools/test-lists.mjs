import assert from 'node:assert';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../docs/lists-core.js');
const D = require('../docs/difficult-core.js');
const S = require('../docs/sync-core.js');

// Presets exist, Difficult first
let store = L.ensurePresets(null);
assert.deepEqual(L.visibleLists(store).map(l => l.id),
  ['difficult', 'exam', 'verbs', 'daily', 'favorites']);

// Existing difficult words untouched by lists store creation
let difficult = D.setDifficult({}, 'der bahnhof|station', true, 1000);
store = L.setMember(store, 'exam', 'der bahnhof|station', true, 1001);
assert.equal(D.count(difficult), 1);
assert.deepEqual(L.activeKeys(store, 'exam'), ['der bahnhof|station']);

// Word in multiple lists; removal from one keeps the other
store = L.setMember(store, 'verbs', 'gehen|to go', true, 1002);
store = L.setMember(store, 'exam', 'gehen|to go', true, 1003);
store = L.setMember(store, 'exam', 'gehen|to go', false, 1004);
assert.deepEqual(L.activeKeys(store, 'exam'), ['der bahnhof|station']);
assert.deepEqual(L.activeKeys(store, 'verbs'), ['gehen|to go']);

// Custom list create/rename/delete; presets cannot be deleted
const made = L.createList(store, 'Travel words', '#5aa9ff', 2000);
store = made.store; assert.ok(made.id);
store = L.setMember(store, made.id, 'das ticket|ticket', true, 2001);
store = L.renameList(store, made.id, 'Trip', '#ff7a6b', 2002);
assert.equal(L.visibleLists(store).find(l => l.id === made.id).name, 'Trip');
store = L.deleteList(store, 'exam', 2003);
assert.ok(L.visibleLists(store).some(l => l.id === 'exam'));
store = L.deleteList(store, made.id, 2004);
assert.ok(!L.visibleLists(store).some(l => l.id === made.id));
// members retained under tombstone (words/progress not deleted)
assert.deepEqual(L.activeKeys(store, made.id), ['das ticket|ticket']);

// Clear list tombstones members only
store = L.clearList(store, 'verbs', 3000);
assert.deepEqual(L.activeKeys(store, 'verbs'), []);

// Sync merge: latest event wins both ways, no resurrection
let a = L.ensurePresets(null);
a = L.setMember(a, 'exam', 'x|y', true, 100);
let b = L.setMember(L.ensurePresets(null), 'exam', 'x|y', false, 200);
assert.deepEqual(L.activeKeys(L.mergeStores(a, b), 'exam'), []);
assert.deepEqual(L.activeKeys(L.mergeStores(b, a), 'exam'), []);
const c1 = L.createList(a, 'Mine', '#4cc9a6', 100);
let c2 = L.deleteList(c1.store, c1.id, 300);
assert.ok(!L.visibleLists(L.mergeStores(c1.store, c2)).some(l => l.id === c1.id));
// older payload without lists still validates; new payload validates
assert.equal(S.progressPayloadProblem({ app: 'deutsch-daily-srs', state: {} }), null);
assert.equal(S.progressPayloadProblem({ app: 'deutsch-daily-srs', state: {}, lists: store }), null);
assert.ok(S.progressPayloadProblem({ app: 'deutsch-daily-srs', state: {}, lists: { bad: 1 } }));
console.log('lists tests passed');
