import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { discoverCollections, readDesktopActivity } from './anki-desktop.mjs';

const { values } = parseArgs({
  options: { port: { type: 'string', default: '4173' }, anki: { type: 'string' } }
});
const port = Number(values.port);
const collection = values.anki ? resolve(values.anki) : '';
const webRoot = fileURLToPath(new URL('../docs/', import.meta.url));
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm', '.png': 'image/png' };
const host = '127.0.0.1';
const localHeaders = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const respond = (response, code, body) => {
  response.writeHead(code, { ...localHeaders, 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
};
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Choose a port from 1024 to 65535.');
if (collection && !/\.anki2$/i.test(collection)) throw new Error('Pass the path to collection.anki2.');
const detected = collection ? [] : await discoverCollections();
let desktopRead;

const server = createServer(async (request, response) => {
  if (request.headers.host !== host + ':' + port && request.headers.host !== 'localhost:' + port) {
    return respond(response, 403, { error: 'This service accepts only local preview requests.' });
  }
  if (request.method !== 'GET') return respond(response, 405, { error: 'This service is read-only.' });
  try {
    const url = new URL(request.url, 'http://' + host);
    if (url.pathname.startsWith('/api/')) {
      if (request.headers['x-deutsch-daily'] !== 'sync' ||
        (request.headers['sec-fetch-site'] && request.headers['sec-fetch-site'] !== 'same-origin')) {
        return respond(response, 403, { error: 'Open the local Deutsch Daily app to sync.' });
      }
      if (url.pathname === '/api/status') return respond(response, 200, { desktop: true });
      if (url.pathname !== '/api/activity') return respond(response, 404, { error: 'Unknown desktop sync endpoint.' });
      try {
        desktopRead ??= readDesktopActivity(collection, detected).finally(() => { desktopRead = null; });
        return respond(response, 200, await desktopRead);
      } catch (error) {
        return respond(response, 409, { error: error.message });
      }
    }
    const pathname = decodeURIComponent(url.pathname);
    if (!/^\/[a-z0-9./_-]*$/i.test(pathname) || pathname.split('/').includes('..')) {
      return respond(response, 404, { error: 'Page not found.' });
    }
    const path = resolve(webRoot, '.' + pathname, ...(pathname.endsWith('/') ? ['index.html'] : []));
    const folder = resolve(webRoot) + sep;
    if (!path.startsWith(folder)) return respond(response, 404, { error: 'Page not found.' });
    const content = await readFile(path);
    response.writeHead(200, { ...localHeaders, 'Content-Type': mime[extname(path)] ?? 'text/plain; charset=utf-8' });
    response.end(content);
  } catch {
    if (!response.headersSent) respond(response, 404, { error: 'Page not found.' });
    else response.end();
  }
});
server.listen(port, host, () => console.log('Deutsch Daily is ready at http://' + host + ':' + port + '/'));
