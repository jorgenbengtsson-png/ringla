// Ringla – Vercel serverless: delad topplista (spec §6)
//   GET  /api/highscores        → { v1: [...], v2: [...] }
//   POST /api/highscores        → { variant, name, score } → uppdaterad lista
//
// Servern validerar, sorterar in posten och trimmar till topp 5 server-side.
// Klienten skickar aldrig hela listan → inga race conditions vid samtidiga spelare.
//
// Datalager: Upstash Redis via REST (beroendefritt – bara fetch). Sätt env
//   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN  (eller Vercels
//   KV_REST_API_URL + KV_REST_API_TOKEN). Saknas de används ett icke-beständigt
//   minneslager (per instans) så funktionen aldrig kraschar – byt till Redis i produktion.

const KEY = 'ringla:highscores';
const MAX = 5;

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const hasRedis = Boolean(REDIS_URL && REDIS_TOKEN);

// v1: lägre tid vinner. v2: högre poäng vinner.
const sorter = (variant) => (a, b) => (variant === 1 ? a.score - b.score : b.score - a.score);

// ---- Upstash REST-anrop: skicka ett kommando som JSON-array ----
async function redis(cmd) {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  return (await res.json()).result;
}

const mem = { v1: [], v2: [] }; // fallback utan Redis

async function readAll() {
  if (!hasRedis) return mem;
  const raw = await redis(['GET', KEY]);
  return raw ? JSON.parse(raw) : { v1: [], v2: [] };
}

async function writeAll(data) {
  if (!hasRedis) {
    mem.v1 = data.v1;
    mem.v2 = data.v2;
    return;
  }
  await redis(['SET', KEY, JSON.stringify(data)]);
}

// ---- enkel rate-limit per IP (best-effort, per instans) ----
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 10000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 8; // max 8 skrivningar / 10 s
}

function validate(variant, name, score) {
  if (variant !== 1 && variant !== 2) return 'Ogiltig variant';
  if (typeof name !== 'string' || name.length > 12) return 'Ogiltigt namn';
  if (typeof score !== 'number' || !Number.isFinite(score)) return 'Ogiltigt score';
  if (variant === 1 && (score <= 0 || score > 3_600_000)) return 'Score utanför intervall';
  if (variant === 2 && (score < 0 || score > 100_000)) return 'Score utanför intervall';
  return null;
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      return res.status(200).json(await readAll());
    }

    if (req.method === 'POST') {
      const ip = (req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
      if (rateLimited(ip)) return res.status(429).json({ error: 'För många försök' });

      let body = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          return res.status(400).json({ error: 'Ogiltig JSON' });
        }
      }
      const { variant, score } = body || {};
      const name = ((body?.name ?? '').trim() || 'Anonym').slice(0, 12);
      const err = validate(variant, name, score);
      if (err) return res.status(400).json({ error: err });

      const data = await readAll();
      const key = `v${variant}`;
      const entry = { name, score, date: new Date().toISOString().slice(0, 10) };
      data[key] = [...(data[key] || []), entry].sort(sorter(variant)).slice(0, MAX);
      await writeAll(data);
      return res.status(200).json(data);
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: 'Serverfel', detail: String(e?.message || e) });
  }
}
