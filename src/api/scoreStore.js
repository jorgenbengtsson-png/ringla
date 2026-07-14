// Ringla – topplistelagring (spec §6)
// Primärt: Vercel API (/api/highscores). Fallback: localStorage så att appen
// fungerar i ren `vite dev` utan serverless-funktioner.

const LS_KEY = 'ringla-highscores-v1';
const API = '/api/highscores';

// v1: lägre tid vinner. v2: högre poäng vinner.
export const betterFirst = (variant) => (a, b) =>
  variant === 1 ? a.score - b.score : b.score - a.score;

export function qualifies(list, score, variant) {
  if (list.length < 5) return true;
  const worst = list[list.length - 1].score;
  return variant === 1 ? score < worst : score > worst;
}

function trimTop5(list, variant) {
  return [...list].sort(betterFirst(variant)).slice(0, 5);
}

// ---- localStorage-fallback ----
function lsLoad() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return { v1: [], v2: [] };
}

function lsSave(variant, entry) {
  const data = lsLoad();
  const key = `v${variant}`;
  data[key] = trimTop5([...(data[key] || []), entry], variant);
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
  return data;
}

let useFallback = false;

async function tryFetch(url, opts) {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const scoreStore = {
  // Hämta { v1:[...], v2:[...] }
  async load() {
    if (!useFallback) {
      try {
        return await tryFetch(API);
      } catch {
        useFallback = true; // ingen backend tillgänglig – gå över till lokalt
      }
    }
    return lsLoad();
  },

  // Spara en post; servern trimmar atomiskt och returnerar uppdaterad lista.
  async save({ variant, name, score }) {
    const entry = {
      name: (name || 'Anonym').slice(0, 12),
      score,
      date: new Date().toISOString().slice(0, 10),
    };
    if (!useFallback) {
      try {
        return await tryFetch(API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ variant, name: entry.name, score }),
        });
      } catch {
        useFallback = true;
      }
    }
    return lsSave(variant, entry);
  },
};
