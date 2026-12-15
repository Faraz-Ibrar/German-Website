(function (root) {
  'use strict';
  const decoder = new TextDecoder();
  const sectionPattern = /(?:^|::|\u001f)0?([1-6])\s+(?:Nouns|Verbs|Adjectives|Numbers|Cases|Grammar)\b/i;
  const limit = 48 * 1024 * 1024;
  function sectionFromDeck(name) {
    const path = String(name ?? '').replace(/\u001f/g, '::');
    const match = path.match(sectionPattern);
    return match && /(?:^|::)German A1(?:::|$)/i.test(path) ? Number(match[1]) - 1 : undefined;
  }

  function clean(value) {
    const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
    return String(value ?? '').replace(/\[sound:[^\]]*\]/g, '')
      .replace(/<(?:br|\/div|\/p)\b[^>]*>/gi, ' ').replace(/<[^>]*>/g, '')
      .replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (_, item) => {
        if (!item.startsWith('#')) return entities[item.toLowerCase()];
        const code = item[1].toLowerCase() === 'x' ? parseInt(item.slice(2), 16) : Number(item.slice(1));
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
      }).normalize('NFC').replace(/\s+/g, ' ').trim();
  }

  async function unzipDatabase(bytes, zstd) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = view.byteLength - 22;
    const earliest = Math.max(0, end - 65535);
    while (end >= earliest && (view.getUint32(end, true) !== 0x06054b50 ||
      end + 22 + view.getUint16(end + 20, true) !== view.byteLength)) end--;
    if (end < earliest || view.getUint16(end + 4, true) || view.getUint16(end + 6, true)) {
      throw new Error('This file is not a supported Anki ZIP package.');
    }
    const entries = new Map();
    let offset = view.getUint32(end + 16, true);
    for (let i = 0; i < view.getUint16(end + 10, true); i++) {
      if (offset + 46 > end || view.getUint32(offset, true) !== 0x02014b50) throw new Error('Anki ZIP directory is damaged.');
      const nameSize = view.getUint16(offset + 28, true);
      const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameSize));
      if (/^collection\.anki(?:21b|21|2)$/.test(name)) {
        entries.set(name, [view.getUint32(offset + 42, true), view.getUint16(offset + 10, true),
          view.getUint32(offset + 20, true), view.getUint32(offset + 24, true)]);
      }
      offset += 46 + nameSize + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
    }
    const name = ['collection.anki21b', 'collection.anki21', 'collection.anki2'].find(key => entries.has(key));
    if (!name) throw new Error('This package has no Anki collection database.');
    const [header, method, length, size] = entries.get(name);
    if (header + 30 > end || length > limit || size > limit || view.getUint32(header, true) !== 0x04034b50) {
      throw new Error('The Anki database is damaged or exceeds the 48 MB import limit.');
    }
    const start = header + 30 + view.getUint16(header + 26, true) + view.getUint16(header + 28, true);
    if (start + length > end || ![0, 8].includes(method)) throw new Error('Unsupported Anki ZIP compression.');
    let data = bytes.subarray(start, start + length);
    if (method === 8) {
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const output = new Uint8Array(size);
      let cursor = 0;
      while (true) {
        const { done, value } = await stream.read();
        if (done) break;
        if (cursor + value.length > size) {
          await stream.cancel();
          throw new Error('The Anki ZIP entry has an invalid size.');
        }
        output.set(value, cursor);
        cursor += value.length;
      }
      if (cursor !== size) throw new Error('The Anki ZIP entry is incomplete.');
      data = output;
    }
    if (name.endsWith('b')) data = await zstd(data);
    if (data.length > limit || decoder.decode(data.subarray(0, 15)) !== 'SQLite format 3') {
      throw new Error('Unable to read the Anki SQLite database.');
    }
    return data;
  }

  function summarize(all) {
    const hasDecks = all("SELECT name FROM sqlite_master WHERE type='table' AND name='decks'").length > 0;
    const decks = hasDecks ? all('SELECT id, name FROM decks') :
      Object.values(JSON.parse(all('SELECT decks FROM col')[0]?.decks || '{}'));
    const sections = new Map(decks.flatMap(deck => {
      const section = sectionFromDeck(deck.name);
      return section === undefined ? [] : [[Number(deck.id), section]];
    }));
    if (!sections.size) throw new Error('No matching German A1 subdecks. Export the German A1 parent deck with its six numbered sections.');
    const deckIds = [...sections.keys()].join(',');
    const cards = all(`SELECT c.id, c.did, c.odid, n.guid, n.flds
      FROM cards c JOIN notes n ON n.id = c.nid
      WHERE c.did IN (${deckIds}) OR c.odid IN (${deckIds})`).map(row => {
      const [front, back, detail, source, tag] = row.flds.split('\u001f').map(clean);
      return { ankiId: row.id, guid: row.guid, section: sections.get(row.odid || row.did) ?? sections.get(row.did),
        front, back, detail, source, tag };
    }).filter(card => card.front && card.back);
    const events = all(`SELECT r.id AS at, r.cid AS cardId, r.ease, r.type, r.lastIvl
      FROM revlog r JOIN cards c ON r.cid = c.id
      WHERE (c.did IN (${deckIds}) OR c.odid IN (${deckIds})) AND r.ease BETWEEN 1 AND 4
      ORDER BY r.id`);
    return { format: 'deutsch-daily-anki', version: 1, cards, events };
  }

  const api = { clean, sectionFromDeck, summarize, unzipDatabase };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.AnkiCore = api;
})(globalThis);
