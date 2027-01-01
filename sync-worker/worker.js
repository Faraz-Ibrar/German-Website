/* Deutsch Daily private sync Worker (Cloudflare Workers + KV).
 *
 * Stores one review-progress payload per private sync code so the
 * German site can sync between phone and laptop. The sync code itself
 * is never stored: the KV key is the SHA-256 hash of the code, so
 * reading the KV namespace does not reveal anyone's code. Nothing
 * (codes or payloads) is logged.
 *
 * API:
 *   GET  /            -> {ok:true, service:"deutsch-daily-sync"}
 *   GET  /progress    -> header X-Sync-Code; 200 {payload, updatedAt}
 *                        or 404 {error:"not found"}
 *   PUT  /progress    -> header X-Sync-Code, JSON body {payload};
 *                        200 {ok:true, updatedAt}
 *
 * Requires a KV namespace bound as SYNC_KV (see README.md).
 */

const ALLOWED_ORIGINS = new Set(['https://faraz-ibrar.github.io']);
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const MIN_CODE_LENGTH = 12;
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB, progress is a few tens of KB

function allowedOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return null; // non-browser client (curl, health checks)
  if (ALLOWED_ORIGINS.has(origin) || LOCAL_ORIGIN.test(origin)) return origin;
  return false; // browser origin we do not serve
}

function corsHeaders(origin) {
  if (!origin) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'X-Sync-Code, Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) }
  });
}

function normalizeCode(code) {
  return String(code || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function syncCodeProblem(code) {
  const normalized = normalizeCode(code);
  if (!normalized) return 'missing sync code';
  if (normalized.replace(/-/g, '').length < MIN_CODE_LENGTH) return 'sync code too short';
  if (!/^[A-Z0-9-]+$/.test(normalized)) return 'sync code has invalid characters';
  return null;
}

/* Same shape the site's manual export produces. */
export function progressPayloadProblem(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return 'payload missing';
  if (payload.app !== 'deutsch-daily-srs') return 'payload is not Deutsch Daily progress';
  if (!payload.state || typeof payload.state !== 'object' || Array.isArray(payload.state)) {
    return 'payload has no word records';
  }
  const keys = Object.keys(payload.state);
  if (keys.length > 20000) return 'payload has too many word records';
  for (const key of keys) {
    const card = payload.state[key];
    if (!card || typeof card !== 'object' || Array.isArray(card)) return 'payload has a damaged word record';
  }
  if (payload.difficult != null) {
    if (typeof payload.difficult !== 'object' || Array.isArray(payload.difficult)) {
      return 'payload has a damaged difficult-words list';
    }
    const difficultKeys = Object.keys(payload.difficult);
    if (difficultKeys.length > 20000) return 'payload has too many difficult words';
    for (const key of difficultKeys) {
      const record = payload.difficult[key];
      if (!record || typeof record !== 'object' || Array.isArray(record) ||
          (record.addedAt != null && typeof record.addedAt !== 'number') ||
          (record.removedAt != null && typeof record.removedAt !== 'number')) {
        return 'payload contains a damaged difficult-word record';
      }
    }
  }
  if (payload.selection != null &&
      (typeof payload.selection !== 'object' || Array.isArray(payload.selection))) {
    return 'payload has damaged settings';
  }
  return null;
}

async function kvKeyFor(code) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalizeCode(code)));
  return 'progress:' + [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function handleRequest(request, env) {
  const origin = allowedOrigin(request);
  if (origin === false) return json({ error: 'origin not allowed' }, 403, null);

  const url = new URL(request.url);

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  if (url.pathname === '/' && request.method === 'GET') {
    return json({ ok: true, service: 'deutsch-daily-sync' }, 200, origin);
  }

  if (url.pathname !== '/progress') return json({ error: 'not found' }, 404, origin);
  if (request.method !== 'GET' && request.method !== 'PUT') {
    return json({ error: 'method not allowed' }, 405, origin);
  }
  if (!env || !env.SYNC_KV) {
    return json({ error: 'sync storage is not configured (missing SYNC_KV binding)' }, 500, origin);
  }

  const code = request.headers.get('X-Sync-Code') || '';
  const problem = syncCodeProblem(code);
  if (problem) return json({ error: problem }, 400, origin);
  const key = await kvKeyFor(code);

  if (request.method === 'GET') {
    const stored = await env.SYNC_KV.get(key);
    if (!stored) return json({ error: 'not found' }, 404, origin);
    let record;
    try { record = JSON.parse(stored); } catch { return json({ error: 'stored data is damaged' }, 500, origin); }
    return json({ payload: record.payload, updatedAt: record.updatedAt }, 200, origin);
  }

  /* PUT */
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (declared > MAX_BODY_BYTES) return json({ error: 'payload too large' }, 413, origin);
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return json({ error: 'payload too large' }, 413, origin);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'body must be JSON' }, 400, origin); }
  const payloadProblem = progressPayloadProblem(body && body.payload);
  if (payloadProblem) return json({ error: payloadProblem }, 400, origin);

  const updatedAt = new Date().toISOString();
  await env.SYNC_KV.put(key, JSON.stringify({ updatedAt, payload: body.payload }));
  return json({ ok: true, updatedAt }, 200, origin);
}

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  }
};
