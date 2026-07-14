# Ringla – spelspecifikation

**Version:** 1.1 (2026-07-13)
**Status:** Klar för implementation
**Referensprototyp:** `ringspel-skiss-v6.jsx` (React-artifact, all spellogik verifierad)
**Målplattform:** Mobil webb (touch först), deploy på Vercel

---

## 1. Översikt

Ringla är ett pusselspel med tre koncentriska ringar uppdelade i tårtbits-segment ("brickor"). Spelaren ska hitta tre brickor — en per ring — som ligger i rät linje från mittpunkten och delar minst en egenskap. Spelet har två lägen:

| Läge | Arbetsnamn | Mekanik | Mål |
|---|---|---|---|
| Variant 1 | **Varv** | Ringarna roterar automatiskt; spelaren drar ett streck från mitten | Tömma brickpoolen på kortast tid |
| Variant 2 | **Puls** | Fast linje kl 12; spelaren vrider ringarna manuellt mot en krympande tidsgräns | Flest poäng innan tiden tar slut |

Lägesnamnen Varv/Puls är förslag (samma namnlogik som Linjeras Blixt/Lugn) och kan bytas.

---

## 2. Spelplan och geometri

Spelplanen ritas i SVG med `viewBox="-240 -240 480 480"`, origo i hjulets centrum.

| Ring | Segment | Inre radie | Yttre radie | Symbolstorlek | Rotation (variant 1) |
|---|---|---|---|---|---|
| Inre | 6 | 54 | 108 | 16 | **+8°/s** (medurs) |
| Mellan | 8 | 114 | 168 | 14 | **−12°/s** (moturs) |
| Yttre | 12 | 174 | 228 | 12 | **−5°/s** (moturs) |

- Totalt 26 brickor på plan (6 + 8 + 12).
- Navet i mitten har radie **44** (`HUB_R`).
- Segment ritas som annulära sektorer; segment *i* täcker vinkelintervallet `[i·seg, (i+1)·seg)` grader i ringens lokala koordinater, där `seg = 360/n`.
- Vilken bricka som ligger under en skärmvinkel θ: `idx = floor(mod(θ − ringRotation, 360) / seg)`.
- Symboler roterar med sin ring men hålls upprätta via motrotation (`rotate(−ringRotation)` på symbolgruppen).

---

## 3. Brickattribut

Varje bricka slumpas oberoende ur:

| Kategori | Nyckel | Varianter | Värden |
|---|---|---|---|
| Bakgrundsfärg | `bg` | 4 | `#DCEFE4` (mint), `#F2CFDB` (rosa), `#F5EAD3` (sand), `#DCE8F6` (ljusblå) |
| Symbolform | `shape` | 4 | cirkel, stjärna (5-uddig), kvadrat, triangel |
| Symbolfärg | `symColor` | 4 | `#C0392B` (röd), `#1F4E9C` (blå), `#E67E22` (orange), `#1E7D4E` (grön) |
| Fyllning | `fill` | 4 | solid, kontur (outline), randig (45°-stripes), prickig (dot-pattern) |

**Viktigt:** Variant 1 använder endast de tre första kategorierna (all fyllning = solid). Variant 2 använder alla fyra. Bakgrundsfärger är pasteller och symbolfärger mättade/mörka — detta är avsiktligt för att spelaren inte ska förväxla de två färgkategorierna.

Randiga/prickiga mönster ritas som SVG-`<pattern>` per symbolfärg (stripes: 6×6 px, rotate(45), 3 px band; prickar: 7×7 px, r=1,7) med tunn kontur (1,5 px) i symbolfärgen för läsbarhet.

---

## 4. Variant 1 · Varv (roterande)

![Variant 1 – spelvy](bilder/v1_spelvy.png)

### Regler
1. Ringarna roterar kontinuerligt enligt tabellen i §2.
2. **Draget måste börja i navet** (pointerdown med radie < `HUB_R`). Pekar spelaren ned utanför navet händer inget utom en diskret hint ("Börja strecket i mitten").
3. När fingret **korsar ut ur navet låses riktningen och utvärderas omedelbart** mot brickornas position i det ögonblicket. Ett vitt streck blixtrar till i den låsta riktningen (~300 ms). Det är därmed omöjligt att svepa strecket runt hjulet för att leta efter en trio — och eftersom utvärderingen sker vid navutträdet (inte vid släpp) går det inte heller att hålla en låst riktning och vänta in att ringarna roterar rätt brickor på plats. Släpp inne i navet = avbrutet drag. Ingen live-markering av brickor sker i denna variant.
4. **Träff:** minst en olåst kategori (`bg`/`shape`/`symColor`) är identisk på alla tre brickorna → poäng, de tre brickorna ersätts med nya slumpade, poolen minskar med 3.
5. **Kategorilås:** den kategori som just gav poäng låses i **1 drag**. Vid flera samtidiga matchande kategorier används/låses den första i ordningen bg → shape → symColor.
6. **Miss:** de tre brickorna blinkar rött (§7) och meddelande visas — "Ingen matchning" eller "Kategorin är låst!".
7. Poolen börjar på **30** brickor (10 omgångar à 3). När poolen är tom är spelet klart och sluttiden fryses.

### HUD och lås-display
- Uppåträknande timer (0,1 s-upplösning, format `m:ss,t`) + "Brickor kvar: N".
- Låset visas i **navet**: kategori-ikon (1,4× skala) med rött kryss, textetikett under (t.ex. "symbol"), röd navkant. Utan lås: grå text "inga lås".

![Variant 1 – draget streck, träff och låst kategori](bilder/v1_streck.png)

---

## 5. Variant 2 · Puls (tempo)

![Variant 2 – spelvy](bilder/v2_spelvy.png)

### Regler
1. En **fast streckad linje kl 12** (från navkant till yttre ringens kant). Ringarna roterar inte automatiskt.
2. Spelaren **vrider valfri ring** genom att dra i den (ringen bestäms av var fingret sätts ned, via radien). Brickorna som ligger på linjen markeras live med vit kant.
3. **Inlåsning:** spelaren trycker på **navet ("LÅS IN")** för att utvärdera linjen. Släpp av ringvridning utvärderar *inte* — detta förhindrar oavsiktliga serier under vridning.
4. **Träff via tryck:** +1 poäng. **Träff via timeout ("safe"):** om tiden går ut och linjen råkar innehålla en giltig serie räknas den automatiskt, men ger bara **+0,5 poäng**.
5. **Game over:** tiden går ut *utan* giltig serie på linjen.
6. Vid poäng ersätts de tre brickorna på linjen med nya — de nya slumpas om (max 30 försök) tills de **inte** bildar någon giltig serie i någon kategori, så att auto-poäng aldrig uppstår.
7. **Kategorilås:** använd kategori låses i **2 drag**. Två kategorier kan alltså vara låsta samtidigt, med olika återstående livslängd.
8. Startbrädet kontrolleras på samma sätt: linjen kl 12 får inte innehålla en giltig serie vid start.

### Tidsschema
Omgångstiden krymper enligt fast schema (totalt 380 omgångar, därefter konstant 2 s):

| Omgångar | Sekunder | | Omgångar | Sekunder |
|---|---|---|---|---|
| 2 | 10,0 | | 15 | 5,0 |
| 3 | 9,0 | | 20 | 4,5 |
| 4 | 8,0 | | 30 | 4,0 |
| 5 | 7,5 | | 40 | 3,5 |
| 6 | 7,0 | | 50 | 3,0 |
| 8 | 6,5 | | 75 | 2,5 |
| 10 | 6,0 | | 100 | 2,0 |
| 12 | 5,5 | | | |

*(Obs: "6,5" var "6,6" i ursprungsanteckningen men antogs vara felskrivning i den jämna halvsekundsserien — bekräftat OK att ändra vid behov.)*

### HUD och lås-display
- Rad: "Omgång N · Poäng: X · Y,Y s".
- **Kategoripanel** ovanför hjulet: alla fyra kategorier alltid synliga som chips (ikon + etikett). Låst chip: gråtonad ikon, rött kryss, röd kant/bakgrundston, röd etikett, samt **räknarbadge** (2 → 1) uppe till höger som visar återstående drag.
- **Nedräkningsstapel** (300 px): grön, blir röd under 25 %.
- **Navet**: visar återstående tid med en decimal + texten "LÅS IN"; fungerar som knapp.

![Variant 2 – två lås med räknare, rött blink vid låst kategori](bilder/v2_last.png)

---

## 6. Poäng, highscore och lagring

- **Variant 1:** resultat = sluttid; lägst vinner. **Variant 2:** resultat = poäng (kan vara halvtal); högst vinner.
- **Topp 5 per variant.** Kvalificerar man sig visas "🏆 Topp 5!" med namninmatning (max 12 tecken, tomt = "Anonym") och Spara-knapp. Post: `{ name, score, date (YYYY-MM-DD) }`.
- Topplistan visas alltid vid spelslut samt via "Topplista"-knapp, båda listorna sida vid sida.
- **Delad topplista** som uppdateras löpande: klienten pollar var 15:e sekund och hämtar senaste listan innan sparning.

### Lagringsarkitektur (Vercel)
Prototypen abstraherar lagringen bakom `scoreStore.load()` / `scoreStore.save()`. Vid Vercel-deploy:

1. **Frontend:** Vite + React (statiskt). `scoreStore` byts mot `fetch`-anrop.
2. **API-routes** (serverless functions):
   - `GET /api/highscores` → `{ v1: [...], v2: [...] }`
   - `POST /api/highscores` med `{ variant, name, score }` → servern validerar (namnlängd ≤ 12, rimligt score-intervall, rate-limit per IP), sorterar in posten, trimmar till topp 5 **atomiskt server-side**, returnerar uppdaterad lista. Klienten ska aldrig skriva hela listan — det eliminerar race conditions mellan samtidiga spelare.
3. **Datalager:** Vercel KV / Upstash Redis (en JSON-nyckel räcker) eller Supabase om mer struktur önskas.
4. Klienten uppdaterar listan vid: sidladdning, spelslut, lyckad sparning, samt polling var 15 s (kan sänkas till enbart händelsestyrt för att spara anrop).

**Känd begränsning:** utan server-side spelvalidering är topplistan manipulerbar via nätverksanrop. Acceptabelt för hobbybruk; nämns för transparens.

---

## 7. Feedback och animation

| Händelse | Feedback |
|---|---|
| Giltigt drag | Grön flash-text under navet: "Poäng – {kategori}!" (v1) / "Poäng – {kategori} (+1 p)" (v2), 1,3 s |
| Safe (v2 timeout med serie) | Grön flash: "Safe – {kategori} (+0,5 p)" |
| Ogiltigt drag | De tre träffade brickorna **blinkar rött** (fyllning `#C0392B` 55–65 % opacitet, 3 pulser på 0,8 s) + röd flash-text: "Ingen matchning" eller "Kategorin är låst!" |
| Game over (v2) | Röd flash "Tiden ute!" + slutruta |
| Spelklart (v1) | Slutruta "Klart! Tid: m:ss,t" |

Blinket sitter på **segmenten** (roterar med ringen i v1), inte på skärmpositionen.

Öppen designfråga från prototypen: i variant 2 straffar 0,8 s blink dubbelt (tid + väntan) — överväg 0,4 s eller pausad nedräkning under blink. Testa.

---

## 8. Flöden och skärmar

1. **Startskärm (idle):** variantväxlare + instruktionskort "Så spelar du" (regler, kontroller, poäng, lås) + "Starta spel"-knapp. Hjulet syns nedtonat (35 % opacitet) bakom. Timer/nedräkning startar först vid knapptryck.
2. **Spel (playing):** enligt §4/§5.
3. **Slut (done):** slutruta över hjulet, ev. highscore-inmatning, topplista, knappar "Spela igen" (→ idle) och "Topplista".
4. Byte av variant återställer alltid till idle.

---

## 9. Interaktion och touch

- Pointer events (`pointerdown/move/up/cancel`) med `setPointerCapture`.
- **Kritiskt:** sidan får inte scrolla/gunga när man drar i ringarna. Tre lager:
  1. `touch-action: none` på SVG-elementet,
  2. non-passiva `touchstart`/`touchmove`-lyssnare på SVG som kör `preventDefault()`,
  3. `overscroll-behavior: none` på body (stoppar pull-to-refresh).
- Koordinatkonvertering: `getBoundingClientRect` → viewBox-koordinater; vinkel = `atan2(y, x)` (SVG:s y-nedåt ger medurs-positiva vinklar, konsekvent med `rotate()`).
- Ringidentifiering (v2): radien vid pointerdown avgör vilken ring som vrids; `r < HUB_R` = tryck på LÅS IN.
- Streckdrag (v1): pointerdown accepteras endast vid `r < HUB_R`; första pointermove med `r ≥ HUB_R` låser vinkeln och triggar utvärdering (se §4).
- Vridning (v2): `nyRotation = startRotation + (aktuellVinkel − startVinkel)`.

---

## 10. Visuell design

| Token | Värde | Användning |
|---|---|---|
| Bakgrund | `#14161d` | Hela appen (mörkt tema) |
| Kort/nav | `#1d2029` | Paneler, nav |
| Kantlinje | `#2e3340` / `#3a3f4d` | Paneler, knappar |
| Text | `#EDEAE3` | Primär |
| Dämpad text | `#8a8f9d` | Sekundär, etiketter |
| Grön (positiv) | `#7BC496` | Poäng, stapel, LÅS IN, topplista |
| Röd (negativ) | `#C0392B` / ljus `#E08585` | Lås, fel, blink |
| Segmentkant | samma som bakgrund, 2,5 px | Ger "luft" mellan brickor |

- Typsnitt: rundad sans (prototyp: Trebuchet MS/Segoe UI; välj gärna en Google Font som Nunito vid deploy).
- Tabular numerals på alla siffror (timer, poäng, nedräkning).
- Spelplanens bredd: `min(92vw, 440px)`.

---

## 11. Teknisk struktur (förslag)

```
ringla/
├── src/
│   ├── App.jsx              // variantväxling, fas-state (idle/playing/done)
│   ├── components/
│   │   ├── Wheel.jsx        // SVG-hjulet, segment, symboler, blink
│   │   ├── Hub.jsx          // nav: låsdisplay (v1) / LÅS IN + tid (v2)
│   │   ├── CategoryPanel.jsx// v2-panelen med räknare
│   │   ├── Hud.jsx          // timer/poäng/pool-rad + nedräkningsstapel
│   │   ├── StartScreen.jsx  // instruktioner per variant
│   │   └── Leaderboard.jsx  // topplista + namninmatning
│   ├── game/
│   │   ├── constants.js     // färger, ringar, schema, kategorier
│   │   ├── tiles.js         // slumpning, no-auto-match-garanti
│   │   ├── geometry.js      // segPath, idxUnder, vinkelmatte
│   │   └── rules.js         // sharedCats, utvärdering, låslogik, poäng
│   └── api/scoreStore.js    // fetch-wrapper mot /api/highscores
├── api/highscores.js        // Vercel serverless: GET/POST enligt §6
└── bilder/                  // referensmockups (denna spec)
```

Prototypen `ringspel-skiss-v5.jsx` innehåller fungerande referensimplementation av all spellogik (geometri, utvärdering, lås, schema, blink, faser) — återanvänd matematiken därifrån rakt av.

---

## 12. Öppna frågor / att testa vid speltest

1. **Fyllningsläsbarhet:** randig vs prickig i yttre ringens 30°-segment på liten skärm — verifiera på fysisk telefon; ev. öka symbolstorlek eller förenkla mönstren.
2. **Safe-balans (v2):** är +0,5 p för generöst när omgångarna är nere på 2–3 s och safe blir standardstrategi? Alternativ: safe ger 0 p men överlevnad.
3. **Blinklängd i v2:** 0,8 s vs 0,4 s vs pausad klocka (§7).
4. **Nollmatchnings-garanti (v1):** omslumpning efter poäng kan i teorin skapa bräden utan giltig linje i olåsta kategorier. Sannolikheten är låg (~4–5 giltiga linjer i snitt) men överväg en kontroll + tyst omslumpning, alternativt "blanda om"-knapp med tidsstraff.
5. **Tillgänglighet:** bakgrundsfärgs-kategorin saknar redundans för färgblinda (symboler har form + färg, bakgrunder bara färg). Överväg subtil textur/mönsterskillnad per bakgrundsfärg som tillval.
6. **Ljud/haptik:** inte specificerat; kort haptisk puls vid poäng/fel vore naturligt på mobil.

---

## 13. Referensbilder

Samtliga mockups genererade från prototypens exakta geometri och färger:

| Fil | Visar |
|---|---|
| `bilder/v1_spelvy.png` | Variant 1: spelvy, roterande ringar, nav utan lås |
| `bilder/v1_streck.png` | Variant 1: låst streck vid navutträde, de tre utvärderade brickorna, låst kategori i navet, poäng-flash |
| `bilder/v2_spelvy.png` | Variant 2: kategoripanel, nedräkningsstapel, fast linje kl 12, LÅS IN-nav |
| `bilder/v2_last.png` | Variant 2: två låsta kategorier med räknare (2/1), rött blink på linjens brickor, felmeddelande |
