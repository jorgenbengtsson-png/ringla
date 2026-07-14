# Ringla

Pusselspel med tre koncentriska ringar. Två lägen: **Roterande** (töm brickpoolen på kortast tid) och **Tempo** (flest poäng mot en krympande klocka). Byggt med Vite + React, mobil-först. Se [`ringla-spec.md`](ringla-spec.md) för full spec.

## Utveckling

```bash
npm install
npm run dev
```

Öppna adressen Vite skriver ut (t.ex. http://localhost:5173) i en mobilbredd i devtools.

I ren `vite dev` finns ingen serverless-funktion, så topplistan sparas i **localStorage** (automatisk fallback i `src/api/scoreStore.js`). Vill du testa hela API:t lokalt, kör `vercel dev` istället.

## Bygg

```bash
npm run build      # → dist/
npm run preview    # förhandsgranska bygget
```

## Deploy på Vercel

1. Importera repot i Vercel (auto-detekterar Vite).
2. Lägg till en **Redis** (Upstash) från Vercel Marketplace → Storage. Env-variablerna `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (eller motsvarande `KV_REST_API_*`) sätts automatiskt. Då används den delade topplistan; annars faller `api/highscores.js` tillbaka på ett icke-beständigt minneslager.
3. `api/highscores.js` blir en serverless-funktion (`GET`/`POST /api/highscores`) som validerar och trimmar topp 5 server-side – beroendefritt, anropar Upstash REST direkt.

## Struktur

```
src/
  App.jsx              variantväxling, faser (idle/playing/done), spelloop
  components/          Wheel, Hub, CategoryPanel, Hud, StartScreen, Leaderboard, Symbol, CatIcon
  game/                constants, geometry, tiles, rules  (all spellogik)
  api/scoreStore.js    fetch-wrapper mot /api/highscores (+ localStorage-fallback)
api/highscores.js      Vercel serverless: delad topplista
```
