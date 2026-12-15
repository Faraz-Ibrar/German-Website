import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { zstdDecompressSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { summarize, unzipDatabase } = require('../docs/anki-core.js');

export function readCollection(path) {
  const db = new DatabaseSync(path, { readOnly: true, allowExtension: false });
  try {
    db.exec('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;');
    db.exec('BEGIN');
    return summarize(query => db.prepare(query).all());
  } finally {
    db.close();
  }
}

export async function readPackage(path) {
  const bytes = await readFile(path);
  const data = await unzipDatabase(bytes, compressed => zstdDecompressSync(compressed, { maxOutputLength: 48 * 1024 * 1024 }));
  const dir = await mkdtemp(join(tmpdir(), 'deutsch-daily-'));
  try {
    const db = join(dir, 'collection.sqlite');
    await writeFile(db, data);
    return readCollection(db);
  } finally {
    await rm(join(dir, 'collection.sqlite'), { force: true });
    await rm(dir, { force: true, recursive: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , source, output] = process.argv;
  if (!source || !output) {
    console.error('Usage: node tools/anki.mjs <deck.apkg or collection.anki2> <activity.json>');
    process.exitCode = 1;
  } else {
    const data = /\.(?:apkg|colpkg)$/i.test(source) ? await readPackage(source) : readCollection(source);
    await writeFile(output, JSON.stringify(data), { flag: 'wx' });
    console.log(`Exported ${data.cards.length} cards and ${data.events.length} answer events.`);
  }
}
