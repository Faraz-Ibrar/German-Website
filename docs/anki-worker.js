/* global AnkiCore, initSqlJs, fzstd */
'use strict';
importScripts('./anki-core.js', './vendor/sql-wasm.js', './vendor/fzstd.js');

self.onmessage = async ({ data: bytes }) => {
  try {
    const dbBytes = await AnkiCore.unzipDatabase(new Uint8Array(bytes), input => {
      const chunks = [];
      let total = 0;
      const stream = new fzstd.Decompress(chunk => {
        total += chunk.length;
        if (total > 48 * 1024 * 1024) throw new Error('The Anki database exceeds the 48 MB import limit.');
        chunks.push(chunk);
      });
      stream.push(input, true);
      const result = new Uint8Array(total);
      let position = 0;
      for (const chunk of chunks) {
        result.set(chunk, position);
        position += chunk.length;
      }
      return result;
    });
    const SQL = await initSqlJs({ locateFile: file => './vendor/' + file });
    const db = new SQL.Database(dbBytes);
    try {
      db.run('PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;');
      const records = AnkiCore.summarize(query => {
        const statement = db.prepare(query);
        const rows = [];
        try {
          while (statement.step()) rows.push(statement.getAsObject());
        } finally {
          statement.free();
        }
        return rows;
      });
      self.postMessage({ records });
    } finally {
      db.close();
    }
  } catch (error) {
    self.postMessage({ error: error.message || 'The Anki package could not be read.' });
  }
};
