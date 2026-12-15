import { readdir, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { readCollection } from './anki.mjs';

const { clean, sectionFromDeck } = createRequire(import.meta.url)('../docs/anki-core.js');
const ankiConnectUrl = 'http://127.0.0.1:8765/';
const commands = new Set(['version', 'findCards', 'cardsInfo', 'getReviewsOfCards']);
const noDeck = 'No matching German A1 subdecks. Open the Anki profile containing your German A1 deck.';

export async function discoverCollections() {
  const base = process.env.ANKI_BASE ||
    (process.platform === 'win32' && process.env.APPDATA ? join(process.env.APPDATA, 'Anki2') :
      process.platform === 'darwin' ? join(homedir(), 'Library', 'Application Support', 'Anki2') :
        join(process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share'), 'Anki2'));
  const paths = [];
  try {
    for (const entry of await readdir(base, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const path = join(base, entry.name, 'collection.anki2');
      if (await stat(path).then(file => file.isFile()).catch(() => false)) paths.push(path);
    }
  } catch {
    // Anki can still be reached through AnkiConnect on a nonstandard profile path.
  }
  return paths;
}

async function request(action, params = {}) {
  if (!commands.has(action)) throw new Error('Unsupported Anki request.');
  let reply;
  try {
    reply = await fetch(ankiConnectUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, version: 6, params,
        ...(process.env.DEUTSCH_DAILY_ANKICONNECT_KEY ? { key: process.env.DEUTSCH_DAILY_ANKICONNECT_KEY } : {}) }),
      signal: AbortSignal.timeout(4500), redirect: 'error'
    });
  } catch {
    throw new Error('AnkiConnect is unavailable.', { cause: 'unavailable' });
  }
  const response = await reply.json().catch(() => null);
  if (!reply.ok || !response || response.error || !Object.hasOwn(response, 'result')) {
    const auth = /permission|api key|authentication/i.test(String(response?.error));
    throw new Error(auth ?
      'AnkiConnect requires its local API key. Set DEUTSCH_DAILY_ANKICONNECT_KEY before starting the preview.' :
      'AnkiConnect could not read the open collection. Check that Anki has finished syncing and try again.');
  }
  return response.result;
}

async function readLiveActivity() {
  if (await request('version') < 6) throw new Error('Update AnkiConnect to a version that supports API 6.');
  const ids = await request('findCards', { query: 'deck:"German A1"' });
  if (!Array.isArray(ids) || !ids.length) throw new Error(noDeck);
  if (ids.length > 15000) throw new Error('This deck is too large for direct sync.');
  const cards = [];
  const events = [];
  for (let offset = 0; offset < ids.length; offset += 150) {
    const group = await request('cardsInfo', { cards: ids.slice(offset, offset + 150) });
    const accepted = group.flatMap(card => {
      const section = sectionFromDeck(card.deckName);
      if (section === undefined) return [];
      const [front, back, detail, source, tag] = Object.values(card.fields)
        .sort((a, b) => a.order - b.order).map(field => clean(field.value));
      if (!front || !back) return [];
      return [{ ankiId: card.cardId, guid: 'anki-connect:' + card.cardId, section, front, back, detail, source, tag }];
    });
    if (!accepted.length) continue;
    cards.push(...accepted);
    const reviews = await request('getReviewsOfCards', { cards: accepted.map(card => card.ankiId) });
    for (const card of accepted) {
      for (const row of reviews[card.ankiId] ?? []) {
        if (row.ease < 1 || row.ease > 4) continue;
        events.push({ at: row.id, cardId: card.ankiId, ease: row.ease, lastIvl: row.lastIvl, type: row.type });
      }
    }
  }
  if (!cards.length) throw new Error(noDeck);
  return { format: 'deutsch-daily-anki', version: 1, cards, events };
}

export async function readDesktopActivity(collection, detected) {
  if (!collection) {
    try {
      return await readLiveActivity();
    } catch (error) {
      if (error.cause !== 'unavailable') throw error;
    }
  }
  const paths = collection ? [collection] : detected;
  if (!paths.length) throw new Error('Open Anki Desktop with AnkiConnect installed, or import a German A1 export.');
  if (paths.length > 1) throw new Error('Open the correct profile with AnkiConnect, or start the preview with --anki and that profile’s collection path.');
  try {
    return readCollection(paths[0]);
  } catch (error) {
    if ([5, 6].includes(error.errcode)) {
      throw new Error('Anki Desktop is open. For live sync, install AnkiConnect and restart Anki. You can also close Anki and click Sync from Anki again.');
    }
    if (error.message.startsWith('No matching German A1')) throw new Error(noDeck);
    throw new Error('The German A1 collection is unavailable. Check the profile in Anki and try again.');
  }
}
