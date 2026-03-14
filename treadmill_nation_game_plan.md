# The Treadmill Nation
## Full Developer Specification for Cursor

---

## Project Overview

Build a browser-based strategy game called **The Treadmill Nation**. The player is the Prime Minister of a fictional industrializing nation and must balance five competing national metrics over 10 turns by making policy decisions. The game is grounded in the **Treadmill of Production** theory (Gould, Pellow & Schnaiberg 2004) and **Environmental Justice** principles.

**Tech stack:** Vanilla HTML + CSS + JavaScript only. No frameworks, no build tools, no npm. Must run by opening `index.html` directly in any browser.

---

## File Structure

```
treadmill-nation/
├── index.html          ← HTML skeleton, screen divs, canvas, links to CSS/JS
├── css/
│   ├── main.css        ← CSS variables, reset, layout, typography
│   ├── screens.css     ← Per-screen styles (intro, news, map, policy, consequence, end)
│   └── components.css  ← Reusable components: meters, buttons, cards, pixel borders
├── js/
│   ├── state.js        ← Global state object and state mutation helpers
│   ├── map.js          ← Canvas map rendering, tile colors, pollution blending
│   ├── cards.js        ← All 18 policy card definitions (data only)
│   ├── headlines.js    ← News headline generation logic
│   ├── quotes.js       ← Theory quotes bank (keyed by card type)
│   └── game.js         ← Main game logic: initGame, showScreen, startTurn, applyChoice, endGame
└── README.md           ← Brief description of the project
```

**Loading order in `index.html` (order matters):**
```html
<!-- CSS -->
<link rel="stylesheet" href="css/main.css">
<link rel="stylesheet" href="css/components.css">
<link rel="stylesheet" href="css/screens.css">

<!-- JS — data files first, logic last -->
<script src="js/state.js"></script>
<script src="js/quotes.js"></script>
<script src="js/headlines.js"></script>
<script src="js/cards.js"></script>
<script src="js/map.js"></script>
<script src="js/game.js"></script>
```

---

## Screen Flow

The game has 6 distinct screens. Only one is visible at a time. `showScreen(id)` sets `display: none` on all screens then `display: block` on the target.

```
[screen-intro]
      ↓  click "Begin"
[screen-news]   ← auto-tick runs here at start of each turn
      ↓  click "See the Map"
[screen-map]    ← pixel map + dashboard; click "View Policy"
      ↓
[screen-policy] ← policy card with 3–4 choices
      ↓  player clicks a choice
[screen-consequence] ← results, meter changes, theory quote
      ↓  click "Next Turn"
      ↓
   (if turn < 10) → back to [screen-news]
   (if turn = 10 or any meter = 0) → [screen-end]
```

---

## `index.html`

Minimal HTML. No inline styles. No inline scripts. All content is injected by JS or lives in the screen divs.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Treadmill Nation</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/main.css">
  <link rel="stylesheet" href="css/components.css">
  <link rel="stylesheet" href="css/screens.css">
</head>
<body>

  <!-- Screen 1: Intro -->
  <div id="screen-intro" class="screen">
    <div class="intro-container pixel-border">
      <h1 class="game-title">THE TREADMILL NATION</h1>
      <p class="game-subtitle">Can you govern without the treadmill?</p>
      <div class="intro-section">
        <h2>YOUR ROLE</h2>
        <p>You are the newly elected Prime Minister of Verdania, a developing nation caught between economic growth and ecological survival. Corporations demand expansion. Communities demand justice. The planet has limits.</p>
      </div>
      <div class="intro-section">
        <h2>HOW TO PLAY</h2>
        <ul>
          <li>Each turn you receive a policy decision to make</li>
          <li>Your choices affect 5 national metrics and change the map</li>
          <li>Survive 10 turns without any metric hitting zero</li>
          <li>The economy grows automatically every turn — but so does environmental damage</li>
          <li>Some communities will bear more costs than others. That is the point.</li>
        </ul>
      </div>
      <div class="intro-section">
        <h2>THE FIVE METERS</h2>
        <div id="intro-meters"></div>
      </div>
      <button class="btn-primary" onclick="startGame()">BEGIN YOUR TERM</button>
    </div>
  </div>

  <!-- Screen 2: Turn Start / News -->
  <div id="screen-news" class="screen" style="display:none">
    <div class="news-container">
      <div class="news-masthead">
        <span class="news-title">THE VERDANIA GAZETTE</span>
        <span id="news-turn-label" class="news-turn">TURN 1 OF 10</span>
      </div>
      <div id="news-headlines" class="news-headlines"></div>
      <div class="news-meters">
        <h3>NATIONAL STATUS</h3>
        <div id="news-meter-bars"></div>
      </div>
      <button class="btn-primary" onclick="showScreen('screen-map')">SEE THE MAP →</button>
    </div>
  </div>

  <!-- Screen 3: Map + Dashboard -->
  <div id="screen-map" class="screen" style="display:none">
    <div class="map-layout">
      <div class="map-left">
        <h2 class="screen-heading">VERDANIA — TURN <span id="map-turn">1</span></h2>
        <figure>
          <canvas id="game-map" width="560" height="420" title="Map of Verdania showing zone types and pollution levels"></canvas>
          <figcaption id="map-legend" class="map-legend"></figcaption>
        </figure>
      </div>
      <div class="map-right dashboard">
        <h2 class="screen-heading">NATIONAL METRICS</h2>
        <div id="dashboard-meters"></div>
        <div class="dashboard-footer">
          <button class="btn-primary" onclick="showPolicyCard()">VIEW POLICY REQUEST →</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Screen 4: Policy Card -->
  <div id="screen-policy" class="screen" style="display:none">
    <div class="policy-container">
      <div class="policy-card pixel-border">
        <div id="policy-header" class="policy-header"></div>
        <div id="policy-body" class="policy-body"></div>
        <div id="policy-theory" class="policy-theory"></div>
        <div id="policy-choices" class="policy-choices"></div>
      </div>
    </div>
  </div>

  <!-- Screen 5: Consequence -->
  <div id="screen-consequence" class="screen" style="display:none">
    <div class="consequence-container pixel-border">
      <h2 class="screen-heading">DECISION RECORDED</h2>
      <p id="consequence-summary" class="consequence-summary"></p>
      <div id="consequence-meters" class="consequence-meters"></div>
      <blockquote id="consequence-quote" class="theory-quote"></blockquote>
      <button class="btn-primary" onclick="nextTurn()">NEXT TURN →</button>
    </div>
  </div>

  <!-- Screen 6: End -->
  <div id="screen-end" class="screen" style="display:none">
    <div class="end-container pixel-border">
      <div id="end-icon" class="end-icon"></div>
      <h2 id="end-title" class="end-title"></h2>
      <p id="end-message" class="end-message"></p>
      <div id="end-report" class="end-report"></div>
      <button class="btn-primary" onclick="initGame()">PLAY AGAIN</button>
    </div>
  </div>

  <script src="js/state.js"></script>
  <script src="js/quotes.js"></script>
  <script src="js/headlines.js"></script>
  <script src="js/cards.js"></script>
  <script src="js/map.js"></script>
  <script src="js/game.js"></script>
</body>
</html>
```

---

## `css/main.css`

Global reset, CSS variables, layout, and typography.

```css
@import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');

:root {
  --bg-dark:       #1e1e14;
  --bg-panel:      #2a2a1c;
  --bg-card:       #343424;
  --text-primary:  #e8e0c8;
  --text-muted:    #9a9278;
  --text-dim:      #5a5448;
  --accent-amber:  #c8a84b;
  --accent-green:  #5a9e6a;
  --accent-red:    #c04a3a;
  --accent-blue:   #4a7ab5;
  --accent-orange: #c4703a;
  --accent-purple: #8b6ab0;
  --meter-gdp:     #c8a84b;
  --meter-employ:  #d4884a;
  --meter-eco:     #5a9e6a;
  --meter-equity:  #4a7ab5;
  --meter-happy:   #a07ab0;
  --positive:      #5a9e6a;
  --negative:      #c04a3a;
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  height: 100%;
  background-color: var(--bg-dark);
  color: var(--text-primary);
  font-family: 'Courier New', Courier, monospace;
  font-size: 14px;
  line-height: 1.6;
}

h1, h2, h3 {
  font-family: 'Press Start 2P', monospace;
  line-height: 1.4;
}

.screen {
  min-height: 100vh;
  padding: 24px;
  display: flex;
  align-items: flex-start;
  justify-content: center;
}

.screen-heading {
  font-size: 10px;
  color: var(--accent-amber);
  letter-spacing: 0.1em;
  margin-bottom: 16px;
  text-transform: uppercase;
}

ul { padding-left: 20px; }
ul li { margin-bottom: 6px; }

a { color: var(--accent-amber); }
```

---

## `css/components.css`

Reusable UI components used across multiple screens.

```css
/* ── Pixel border ── */
.pixel-border {
  border: 3px solid var(--accent-amber);
  box-shadow:
    0 0 0 1px var(--bg-dark),
    0 0 0 5px var(--accent-amber),
    0 0 0 6px var(--bg-dark);
}

/* ── Buttons ── */
.btn-primary {
  font-family: 'Press Start 2P', monospace;
  font-size: 9px;
  background: var(--accent-amber);
  color: var(--bg-dark);
  border: none;
  padding: 12px 24px;
  cursor: pointer;
  letter-spacing: 0.05em;
  transition: background 0.15s, transform 0.1s;
  margin-top: 20px;
  display: inline-block;
}
.btn-primary:hover { background: #e0bc5a; }
.btn-primary:active { transform: scale(0.97); }
.btn-primary:focus { outline: 2px solid var(--text-primary); outline-offset: 2px; }

.btn-choice {
  background: var(--bg-card);
  border: 1px solid var(--text-dim);
  color: var(--text-primary);
  font-family: 'Courier New', monospace;
  font-size: 13px;
  padding: 14px 16px;
  cursor: pointer;
  text-align: left;
  width: 100%;
  transition: border-color 0.15s, background 0.15s;
  margin-bottom: 8px;
}
.btn-choice:hover { border-color: var(--accent-amber); background: #3a3a28; }
.btn-choice:focus { outline: 2px solid var(--accent-amber); }
.btn-choice .choice-label { font-weight: bold; display: block; margin-bottom: 6px; }
.btn-choice .choice-preview { color: var(--text-muted); font-size: 12px; display: block; margin-bottom: 8px; }
.btn-choice .choice-effects { display: flex; flex-wrap: wrap; gap: 6px; }

/* ── Effect badges ── */
.effect-badge {
  font-size: 11px;
  font-weight: bold;
  padding: 2px 7px;
  border-radius: 2px;
  background: var(--bg-dark);
  border: 1px solid currentColor;
}
.effect-badge.positive { color: var(--positive); }
.effect-badge.negative { color: var(--negative); }
.effect-badge.neutral  { color: var(--text-muted); }

/* ── Meter bars ── */
.meter-row {
  margin-bottom: 14px;
}
.meter-label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.meter-label { color: var(--text-muted); }
.meter-value { color: var(--text-primary); font-weight: bold; }
.meter-trend { font-size: 12px; margin-left: 6px; }
.meter-trend.up   { color: var(--positive); }
.meter-trend.down { color: var(--negative); }
.meter-trend.flat { color: var(--text-dim); }

.meter-bar {
  height: 14px;
  background: var(--bg-dark);
  border: 1px solid var(--text-dim);
  border-radius: 2px;
  overflow: hidden;
  position: relative;
}
.meter-fill {
  height: 100%;
  transition: width 0.6s ease;
  border-radius: 1px;
}
.meter-bar.danger .meter-fill {
  animation: pulse-danger 1s infinite;
}
.meter-bar .meter-warning-icon {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 10px;
  display: none;
}
.meter-bar.danger .meter-warning-icon { display: block; }

@keyframes pulse-danger {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.45; }
}

/* ── Theory blockquote ── */
.theory-quote {
  border-left: 3px solid var(--accent-amber);
  padding: 10px 16px;
  margin: 20px 0;
  color: var(--text-muted);
  font-style: italic;
  font-size: 12px;
  background: var(--bg-panel);
}
```

---

## `css/screens.css`

Layout and styles specific to each screen.

```css
/* ── Screen 1: Intro ── */
.intro-container {
  max-width: 720px;
  width: 100%;
  background: var(--bg-panel);
  padding: 40px;
  margin: auto;
}
.game-title {
  font-size: 18px;
  color: var(--accent-amber);
  text-align: center;
  margin-bottom: 8px;
  line-height: 1.5;
}
.game-subtitle {
  text-align: center;
  color: var(--text-muted);
  font-style: italic;
  margin-bottom: 32px;
  font-size: 13px;
}
.intro-section { margin-bottom: 24px; }
.intro-section h2 {
  font-size: 9px;
  color: var(--accent-amber);
  border-bottom: 1px solid var(--text-dim);
  padding-bottom: 6px;
  margin-bottom: 12px;
}
.intro-meter-list { display: flex; flex-direction: column; gap: 8px; }
.intro-meter-item {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
}
.intro-meter-dot {
  width: 14px;
  height: 14px;
  border-radius: 2px;
  flex-shrink: 0;
}
.intro-meter-desc { color: var(--text-muted); }

/* ── Screen 2: News ── */
.news-container {
  max-width: 700px;
  width: 100%;
  background: var(--bg-panel);
  padding: 32px;
  margin: auto;
  border: 1px solid var(--text-dim);
}
.news-masthead {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  border-bottom: 3px double var(--accent-amber);
  padding-bottom: 12px;
  margin-bottom: 20px;
}
.news-title {
  font-family: 'Press Start 2P', monospace;
  font-size: 11px;
  color: var(--accent-amber);
}
.news-turn {
  font-size: 10px;
  color: var(--text-muted);
}
.news-headlines { margin-bottom: 24px; }
.headline-item {
  border-bottom: 1px solid var(--text-dim);
  padding: 10px 0;
  font-size: 13px;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.headline-item::before { content: "▶ "; color: var(--accent-amber); }
.news-meters h3 {
  font-size: 9px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 14px;
}

/* ── Screen 3: Map ── */
.map-layout {
  display: flex;
  gap: 24px;
  width: 100%;
  max-width: 1100px;
  margin: auto;
  align-items: flex-start;
}
.map-left { flex: 0 0 auto; }
#game-map {
  display: block;
  image-rendering: pixelated;
  border: 2px solid var(--accent-amber);
}
.map-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-top: 10px;
  font-size: 11px;
  color: var(--text-muted);
}
.legend-item { display: flex; align-items: center; gap: 5px; }
.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 1px;
  flex-shrink: 0;
}
.map-right.dashboard {
  flex: 1;
  background: var(--bg-panel);
  padding: 24px;
  border: 1px solid var(--text-dim);
  min-width: 260px;
}
.dashboard-footer { margin-top: 24px; }

/* ── Screen 4: Policy ── */
.policy-container {
  max-width: 780px;
  width: 100%;
  margin: auto;
}
.policy-card {
  background: var(--bg-panel);
  padding: 32px;
}
.policy-header {
  border-bottom: 1px solid var(--text-dim);
  padding-bottom: 14px;
  margin-bottom: 16px;
}
.policy-category {
  font-size: 9px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.12em;
  margin-bottom: 6px;
}
.policy-title {
  font-family: 'Press Start 2P', monospace;
  font-size: 11px;
  color: var(--accent-amber);
  line-height: 1.6;
}
.policy-body {
  font-size: 13px;
  line-height: 1.7;
  margin-bottom: 14px;
  color: var(--text-primary);
}
.policy-theory {
  font-size: 11px;
  color: var(--text-muted);
  font-style: italic;
  margin-bottom: 20px;
  padding-left: 12px;
  border-left: 2px solid var(--text-dim);
}
.policy-choices { display: flex; flex-direction: column; }
.choices-heading {
  font-size: 9px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 10px;
}

/* ── Screen 5: Consequence ── */
.consequence-container {
  max-width: 680px;
  width: 100%;
  background: var(--bg-panel);
  padding: 36px;
  margin: auto;
}
.consequence-summary {
  font-size: 13px;
  margin-bottom: 24px;
  line-height: 1.7;
  border-left: 3px solid var(--accent-amber);
  padding-left: 14px;
}
.consequence-meters {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}
.consequence-meter-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  padding: 8px 12px;
  background: var(--bg-card);
  border-radius: 2px;
}
.consequence-change.positive { color: var(--positive); font-weight: bold; }
.consequence-change.negative { color: var(--negative); font-weight: bold; }
.consequence-change.neutral  { color: var(--text-muted); }

/* ── Screen 6: End ── */
.end-container {
  max-width: 640px;
  width: 100%;
  background: var(--bg-panel);
  padding: 40px;
  margin: auto;
  text-align: center;
}
.end-icon { font-size: 48px; margin-bottom: 16px; }
.end-title {
  font-size: 12px;
  color: var(--accent-amber);
  margin-bottom: 20px;
  line-height: 1.6;
}
.end-message {
  font-size: 13px;
  line-height: 1.8;
  color: var(--text-muted);
  margin-bottom: 28px;
}
.end-report {
  background: var(--bg-card);
  padding: 20px;
  margin-bottom: 8px;
  text-align: left;
}
.end-report h3 {
  font-size: 9px;
  color: var(--text-muted);
  margin-bottom: 14px;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}
```

---

## `js/state.js`

Single global state object and pure helper functions. No DOM manipulation here.

```javascript
// ── Zone type constants ──
const ZONES = {
  WILD:  { name: 'Wilderness',      color: '#3a6b47' },
  INDUS: { name: 'Industrial Zone', color: '#6b4f2a' },
  POOR:  { name: 'Poor Community',  color: '#c4703a' },
  RICH:  { name: 'Rich Neighborhood', color: '#4a7ab5' },
  INDIG: { name: 'Indigenous Land', color: '#6b4a8c' },
  RIVER: { name: 'River / Coast',   color: '#2a8c9c' },
  FARM:  { name: 'Farmland',        color: '#9cb84a' },
  EMPTY: { name: 'Urban / Empty',   color: '#888880' },
  FACT:  { name: 'Factory',         color: '#444438' },
  POLL:  { name: 'Polluted',        color: '#6b6050' },
};

// ── Base map (20 cols × 15 rows) ──
const BASE_MAP = [
  ['WILD','WILD','WILD','WILD','WILD','WILD','WILD','WILD','WILD','WILD','RICH','RICH','RICH','RICH','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY'],
  ['INDIG','WILD','WILD','WILD','WILD','WILD','WILD','WILD','WILD','RICH','RICH','RICH','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY'],
  ['INDIG','INDIG','WILD','WILD','WILD','RIVER','WILD','WILD','WILD','RICH','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','INDUS','INDUS','INDUS','EMPTY','EMPTY'],
  ['INDIG','INDIG','WILD','WILD','RIVER','RIVER','WILD','WILD','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','INDUS','INDUS','INDUS','INDUS','EMPTY','EMPTY'],
  ['INDIG','WILD','WILD','RIVER','RIVER','WILD','WILD','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','INDUS','INDUS','INDUS','INDUS','EMPTY','EMPTY','EMPTY'],
  ['WILD','WILD','RIVER','RIVER','WILD','WILD','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','INDUS','INDUS','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY'],
  ['WILD','RIVER','RIVER','WILD','WILD','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY'],
  ['WILD','RIVER','WILD','WILD','EMPTY','EMPTY','EMPTY','EMPTY','POOR','POOR','POOR','POOR','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY'],
  ['WILD','WILD','WILD','EMPTY','EMPTY','EMPTY','EMPTY','POOR','POOR','POOR','POOR','POOR','POOR','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY'],
  ['WILD','WILD','EMPTY','EMPTY','FARM','FARM','FARM','POOR','POOR','POOR','POOR','POOR','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY'],
  ['WILD','EMPTY','EMPTY','FARM','FARM','FARM','FARM','FARM','POOR','POOR','POOR','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY'],
  ['EMPTY','EMPTY','FARM','FARM','FARM','FARM','FARM','FARM','FARM','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY'],
  ['EMPTY','FARM','FARM','FARM','FARM','FARM','FARM','FARM','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY','EMPTY'],
  ['RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER'],
  ['RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER','RIVER'],
];

// ── Meter definitions ──
const METERS = [
  { key: 'gdp',        label: 'GDP / Growth',      color: 'var(--meter-gdp)',    icon: '💰' },
  { key: 'employment', label: 'Employment',         color: 'var(--meter-employ)', icon: '👷' },
  { key: 'ecology',    label: 'Ecological Health',  color: 'var(--meter-eco)',    icon: '🌿' },
  { key: 'equity',     label: 'Equity',             color: 'var(--meter-equity)', icon: '⚖️' },
  { key: 'happiness',  label: 'Happiness',          color: 'var(--meter-happy)',  icon: '😊' },
];

// ── Global state ──
const state = {
  turn: 1,
  gdp: 55,
  employment: 50,
  ecology: 65,
  equity: 60,
  happiness: 60,
  happinessTarget: 60,
  prevMeters: {},
  tileState: [],          // 2D array of { zone: string, pollution: number }
  factoryLocations: [],   // [{ row, col }]
  corporatePressure: 0,
  policyDeck: [],
  currentCard: null,
  lastChoice: null,
  gameOver: false,
  gameOverReason: '',
  policyHistory: [],
};

// ── Pure state helpers ──

function clamp(val, min = 0, max = 100) {
  return Math.max(min, Math.min(max, val));
}

function drift(current, target, speed) {
  if (current === target) return current;
  const diff = target - current;
  const step = Math.min(Math.abs(diff), speed) * Math.sign(diff);
  return current + step;
}

function applyAutoTick() {
  state.prevMeters = { ...state };
  state.gdp        = clamp(state.gdp + 3);
  state.ecology    = clamp(state.ecology - 2);
  state.happiness  = clamp(drift(state.happiness, state.happinessTarget, 2));
}

function applyEffects(effects) {
  for (const [key, delta] of Object.entries(effects)) {
    if (key === 'happinessTarget') {
      state.happinessTarget = clamp(state.happinessTarget + delta);
    } else if (key in state) {
      state[key] = clamp(state[key] + delta);
    }
  }
}

function initTileState() {
  state.tileState = BASE_MAP.map(row =>
    row.map(zone => ({ zone, pollution: 0 }))
  );
  state.factoryLocations = [];
}

function spreadPollution() {
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
  for (const { row, col } of state.factoryLocations) {
    for (const [dr, dc] of dirs) {
      const r = row + dr, c = col + dc;
      if (r >= 0 && r < 15 && c >= 0 && c < 20) {
        state.tileState[r][c].pollution = Math.min(1, state.tileState[r][c].pollution + 0.08);
      }
    }
  }
}

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function checkGameOver() {
  const reasons = {
    ecology:    'Verdania\'s ecosystems have collapsed.',
    equity:     'Social inequality has sparked mass uprising.',
    happiness:  'Public misery has brought down the government.',
    gdp:        'The economy has entered total collapse.',
    employment: 'Mass unemployment has destabilized the nation.',
  };
  for (const key of Object.keys(reasons)) {
    if (state[key] <= 0) return { over: true, reason: key, message: reasons[key] };
  }
  return { over: false };
}

function getEndOutcome() {
  const vals = [state.gdp, state.employment, state.ecology, state.equity, state.happiness];
  const min = Math.min(...vals);
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  if (avg >= 55 && min >= 30) return 'sustainable';
  if (avg >= 35) return 'tension';
  return 'collapse';
}
```

---

## `js/map.js`

Canvas rendering only. Reads from `state.tileState`. Never modifies state.

```javascript
const TILE_SIZE = 28;
const MAP_COLS  = 20;
const MAP_ROWS  = 15;

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3), 16);
  const g = parseInt(hex.slice(3,5), 16);
  const b = parseInt(hex.slice(5,7), 16);
  return [r, g, b];
}

function blendColor(baseHex, pollutionLevel) {
  const pollHex = '#6b6050';
  const [br, bg, bb] = hexToRgb(baseHex);
  const [pr, pg, pb] = hexToRgb(pollHex);
  const t = pollutionLevel;
  const r = Math.round(br + (pr - br) * t);
  const g = Math.round(bg + (pg - bg) * t);
  const b = Math.round(bb + (pb - bb) * t);
  return `rgb(${r},${g},${b})`;
}

function renderMap() {
  const canvas = document.getElementById('game-map');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  for (let row = 0; row < MAP_ROWS; row++) {
    for (let col = 0; col < MAP_COLS; col++) {
      const tile = state.tileState[row][col];
      const zoneData = ZONES[tile.zone] || ZONES['EMPTY'];
      const baseColor = zoneData.color;
      const finalColor = blendColor(baseColor, tile.pollution);

      const x = col * TILE_SIZE;
      const y = row * TILE_SIZE;

      // Fill tile
      ctx.fillStyle = finalColor;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

      // Pixel grid border (1px darker)
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

      // Factory icon
      if (tile.zone === 'FACT') {
        ctx.fillStyle = '#c8a84b';
        ctx.font = '14px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🏭', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
      }

      // Pollution shimmer on heavily polluted tiles
      if (tile.pollution > 0.6) {
        ctx.fillStyle = `rgba(107,96,80,${(tile.pollution - 0.6) * 0.5})`;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      }
    }
  }
}

function renderMapLegend() {
  const legend = document.getElementById('map-legend');
  if (!legend) return;
  legend.innerHTML = Object.entries(ZONES)
    .filter(([id]) => id !== 'POLL')
    .map(([id, data]) =>
      `<span class="legend-item">
        <span class="legend-dot" style="background:${data.color}"></span>
        ${data.name}
      </span>`
    ).join('');
}

// Place factory tiles on map when a choice has a mapEffect
function applyMapEffect(effect) {
  if (!effect) return;
  if (effect.type === 'place_factory') {
    let placed = 0;
    for (let row = 0; row < MAP_ROWS && placed < effect.count; row++) {
      for (let col = 0; col < MAP_COLS && placed < effect.count; col++) {
        if (state.tileState[row][col].zone === effect.zone) {
          state.tileState[row][col].zone = 'FACT';
          state.factoryLocations.push({ row, col });
          placed++;
        }
      }
    }
  }
  if (effect.type === 'pollute_river') {
    for (let row = 0; row < MAP_ROWS; row++) {
      for (let col = 0; col < MAP_COLS; col++) {
        if (state.tileState[row][col].zone === 'RIVER') {
          state.tileState[row][col].pollution = Math.min(1, state.tileState[row][col].pollution + effect.amount);
        }
      }
    }
  }
  if (effect.type === 'clear_wilderness') {
    let cleared = 0;
    for (let row = 0; row < MAP_ROWS && cleared < effect.count; row++) {
      for (let col = 0; col < MAP_COLS && cleared < effect.count; col++) {
        if (state.tileState[row][col].zone === 'WILD') {
          state.tileState[row][col].zone = effect.newZone || 'EMPTY';
          cleared++;
        }
      }
    }
  }
}
```

---

## `js/quotes.js`

Theory quotes keyed by topic. Used on the consequence screen.

```javascript
const QUOTES = {
  factory_general:  '"Each round of investment weakened the employment situation for production workers and worsened environmental conditions, but it increased profits." — Gould, Pellow & Schnaiberg (2004)',
  factory_poor:     '"Environmental Justice demands that no community bear a disproportionate share of negative environmental consequences resulting from industrial operations." — Principles of Environmental Justice (1991)',
  factory_refused:  '"Nonelite treadmill participants alter social system–ecosystem interactions through pressuring private capital and state decision makers to make more pro-environmental decisions." — Gould, Pellow & Schnaiberg (2004)',
  fishing:          '"We are eating the ocean alive — the depletion of fish stocks is accelerated by state subsidies to industrial fleets." — Daniel Pauly (2009)',
  wilderness:       '"Far from being the one place on Earth that stands apart from humanity, wilderness is quite profoundly a human creation." — William Cronon (1996)',
  indigenous:       '"Indigenous peoples\' relationships with the natural world are living systems of knowledge that have sustained ecosystems for millennia." — Mariaelena Huambachano (2018)',
  military:         '"Military activities constitute one of the most significant yet understudied sources of environmental degradation globally." — Jorgenson et al. (2016)',
  automation:       '"The treadmill of production led to higher and higher levels of demand for natural resources for a given level of social welfare, while weakening employment." — Gould, Pellow & Schnaiberg (2004)',
  labor:            '"The state-capital alliance creates structural barriers to meaningful environmental and labor protections." — Gould, Pellow & Schnaiberg (2004)',
  corporate_tax:    '"Producers\' access to capital and their assessment of profitability drive decisions that determine access to natural resources and ecosystem waste sinks." — Gould, Pellow & Schnaiberg (2004)',
  toxic_waste:      '"Environmental Justice calls for universal protection from the extraction, production and disposal of toxic and hazardous wastes." — Principles of Environmental Justice (1991)',
  green_energy:     '"The treadmill model challenges us to ask whether ecological modernization can address the fundamental growth imperatives of capitalism." — Gould, Pellow & Schnaiberg (2004)',
  food_sovereignty: '"Indigenous food sovereignty is an act of decolonization — it restores ecological knowledge, community health, and land stewardship." — Mariaelena Huambachano (2018)',
  equity_win:       '"Environmental Justice affirms the fundamental right to political, economic, cultural and environmental self-determination of all peoples." — Principles of Environmental Justice (1991)',
  treadmill_tick:   '"The treadmill is not a metaphor — it is the actual structure of capitalist accumulation, requiring perpetual growth that perpetually degrades the ecological base." — Schnaiberg (1980)',
};
```

---

## `js/headlines.js`

Generates contextual news headlines based on current state values. Returns an array of strings; caller picks 2–3 at random.

```javascript
function generateHeadlines() {
  const h = [];
  const year = 2025 + (state.turn - 1) * 5;

  // GDP headlines
  if (state.gdp >= 75) h.push('GDP SOARS — VERDANIA ATTRACTS RECORD FOREIGN INVESTMENT');
  else if (state.gdp >= 55) h.push('ECONOMY GROWS FOR THIRD CONSECUTIVE YEAR');
  else if (state.gdp < 30)  h.push('ECONOMIC CRISIS DEEPENS AS INVESTMENT FLEES');
  else                       h.push('MIXED ECONOMIC SIGNALS AS GROWTH SLOWS');

  // Ecology headlines
  if (state.ecology < 15)   h.push('EMERGENCY: ECOSYSTEMS AT POINT OF NO RETURN, SCIENTISTS WARN');
  else if (state.ecology < 30) h.push('RIVER CONTAMINATION LEVELS REACH CRITICAL THRESHOLD');
  else if (state.ecology < 45) h.push('POLLUTION REPORTS SPARK COMMUNITY PROTESTS NATIONWIDE');
  else if (state.ecology >= 70) h.push('VERDANIA EARNS REGIONAL ENVIRONMENTAL AWARD');

  // Employment headlines
  if (state.employment < 20)  h.push('UNEMPLOYMENT CRISIS: WORKERS BLOCKADE GOVERNMENT DISTRICT');
  else if (state.employment < 35) h.push('JOB LOSSES MOUNT AS FACTORIES AUTOMATE');
  else if (state.employment >= 70) h.push('LABOR MARKET TIGHTENS — WAGES RISE FOR FIRST TIME IN DECADE');

  // Equity headlines
  if (state.equity < 20)    h.push('WATCHDOG REPORT: POOR COMMUNITIES ABSORB 90% OF INDUSTRIAL POLLUTION');
  else if (state.equity < 35) h.push('INEQUALITY INDEX REACHES HISTORIC HIGH, REPORT FINDS');
  else if (state.equity >= 65) h.push('VERDANIA CITED AS MODEL FOR EQUITABLE DEVELOPMENT');

  // Happiness headlines
  if (state.happiness < 25)  h.push('POLLS: PUBLIC CONFIDENCE IN GOVERNMENT AT ALL-TIME LOW');
  else if (state.happiness < 40) h.push('CITIZENS REPORT DECLINING QUALITY OF LIFE IN ANNUAL SURVEY');
  else if (state.happiness >= 70) h.push('VERDANIANS REPORT HIGHEST LIFE SATISFACTION IN A DECADE');

  // Factory / map headlines
  if (state.factoryLocations.length >= 5) h.push('INDUSTRIALIZATION TRANSFORMS VERDANIA\'S LANDSCAPE FOREVER');
  if (state.factoryLocations.length >= 3) h.push('FACTORY EXPANSION CONTINUES AS CORPORATE LOBBYING INTENSIFIES');

  // Corporate pressure
  if (state.corporatePressure >= 2) h.push('INDUSTRY GROUPS THREATEN TO RELOCATE UNLESS REGULATIONS EASE');

  // Always include a dateline
  h.push(`${year} — VERDANIA ENTERS YEAR ${state.turn * 5} OF YOUR ADMINISTRATION`);

  return h;
}
```

---

## `js/cards.js`

All 18 policy cards. Each card is a plain object. No DOM or state logic here.

```javascript
const POLICY_CARDS = [

  {
    id: 'factory_megacorp',
    title: 'MegaCorp Factory Request',
    category: 'Industrial Development',
    icon: '🏭',
    description: 'MegaCorp International wants to build a chemical plant in Verdania. It will generate significant tax revenue and thousands of jobs. You must decide whether to allow it — and where.',
    theoryNote: 'Treadmill theory: producer decisions are driven by access to capital, labor, and profitability assessments — not community welfare. (Gould, Pellow & Schnaiberg 2004)',
    quoteKey: 'factory_general',
    choices: [
      {
        label: 'Refuse the factory',
        preview: 'MegaCorp withdraws. Corporate lobbying pressure escalates next turn.',
        effects: { gdp: -5, ecology: +3, equity: +2, happinessTarget: -3 },
        mapEffect: null,
        corporatePressure: +1,
      },
      {
        label: 'Build in the industrial zone',
        preview: 'Factory built on existing brownfield. Lower community impact but higher cost.',
        effects: { gdp: +6, employment: +4, ecology: -4 },
        mapEffect: { type: 'place_factory', zone: 'INDUS', count: 2 },
        corporatePressure: -1,
      },
      {
        label: 'Build in the poor community',
        preview: 'Factory displaces residents. Jobs created, but pollution falls on the most vulnerable.',
        effects: { gdp: +9, employment: +7, ecology: -6, equity: -10, happinessTarget: -2 },
        mapEffect: { type: 'place_factory', zone: 'POOR', count: 3 },
        quoteKey: 'factory_poor',
        corporatePressure: -1,
      },
      {
        label: 'Build in the rich neighborhood',
        preview: 'Wealthy residents revolt. Political backlash. Not enough nearby workers.',
        effects: { gdp: +4, employment: +2, ecology: -4, equity: +2, happinessTarget: -8 },
        mapEffect: { type: 'place_factory', zone: 'RICH', count: 2 },
        corporatePressure: -1,
      },
    ],
  },

  {
    id: 'fishing_subsidy',
    title: 'Industrial Fishing Subsidy',
    category: 'Resource Extraction',
    icon: '🎣',
    description: 'Industrial fishing fleets request government subsidies to expand operations. Short-term revenues are attractive, but marine biologists warn of fish stock collapse within years.',
    theoryNote: 'Aquacalypse Now: state-subsidized industrial fleets are destroying the ocean\'s capacity to sustain life. (Pauly 2009)',
    quoteKey: 'fishing',
    choices: [
      {
        label: 'Grant full subsidy to industrial fleet',
        preview: 'Revenue rises. Fish stocks begin collapsing within two turns.',
        effects: { gdp: +5, employment: +2, ecology: -8 },
        mapEffect: { type: 'pollute_river', amount: 0.3 },
        corporatePressure: -1,
      },
      {
        label: 'Redirect subsidies to small-scale fishers',
        preview: 'Coastal communities benefit. Industrial fleet pressure next turn.',
        effects: { gdp: +1, employment: +3, ecology: 0, equity: +5 },
        mapEffect: null,
        corporatePressure: +1,
      },
      {
        label: 'Regulate fleet size and catch limits',
        preview: 'Industry threatens to relocate. Ecology protected long-term.',
        effects: { gdp: -2, ecology: +5, equity: +2, happinessTarget: +2 },
        mapEffect: null,
        corporatePressure: +1,
      },
    ],
  },

  {
    id: 'wilderness_bill',
    title: 'Wilderness Development Bill',
    category: 'Land Use',
    icon: '🌲',
    description: 'A development bill proposes opening Verdania\'s northern wilderness to economic activity. Conservationists and Indigenous leaders oppose it. Corporations call it untapped potential.',
    theoryNote: 'Wilderness is a political construction — its "protection" often serves existing power structures rather than ecological or Indigenous interests. (Cronon 1996)',
    quoteKey: 'wilderness',
    choices: [
      {
        label: 'Clear for farmland',
        preview: 'Wilderness converted. Food production rises, biodiversity lost.',
        effects: { gdp: +3, employment: +2, ecology: -7 },
        mapEffect: { type: 'clear_wilderness', newZone: 'FARM', count: 6 },
      },
      {
        label: 'Sell to resource corporation',
        preview: 'Maximum revenue. Irreversible ecological destruction.',
        effects: { gdp: +10, employment: +2, ecology: -13, equity: -3 },
        mapEffect: { type: 'clear_wilderness', newZone: 'INDUS', count: 8 },
        corporatePressure: -1,
      },
      {
        label: 'Establish conservation law',
        preview: 'Wilderness protected. Industry protests. Ecology rebounds slowly.',
        effects: { gdp: -2, ecology: +7, happiness: +3, happinessTarget: +3 },
        mapEffect: null,
        corporatePressure: +1,
      },
      {
        label: 'Co-manage with Indigenous community',
        preview: 'Sovereignty honored. Ecological knowledge applied. GDP neutral.',
        effects: { gdp: -1, ecology: +5, equity: +7, happinessTarget: +4 },
        mapEffect: null,
        quoteKey: 'indigenous',
        corporatePressure: +1,
      },
    ],
  },

  {
    id: 'military_base',
    title: 'Military Base Expansion',
    category: 'Defense & Security',
    icon: '🪖',
    description: 'National security advisors request a military base expansion near Verdania\'s coastal wetlands. Defense contractors promise economic stimulus. Environmental groups warn of permanent habitat loss.',
    theoryNote: 'Military activities are among the most significant yet least-studied drivers of environmental destruction. (Jorgenson et al. 2016)',
    quoteKey: 'military',
    choices: [
      {
        label: 'Approve expansion near the wetlands',
        preview: 'Defense contracts boost GDP. Wetland ecosystem destroyed.',
        effects: { gdp: +6, employment: +3, ecology: -8, equity: -2 },
        mapEffect: { type: 'pollute_river', amount: 0.25 },
        corporatePressure: -1,
      },
      {
        label: 'Relocate to existing industrial zone',
        preview: 'More expensive. Wetlands spared. Defense establishment unhappy.',
        effects: { gdp: +2, employment: +2, ecology: -2, happinessTarget: -2 },
        mapEffect: { type: 'place_factory', zone: 'INDUS', count: 1 },
      },
      {
        label: 'Refuse expansion entirely',
        preview: 'International pressure event next turn. Ecology protected.',
        effects: { gdp: -3, ecology: +4, equity: +2, happinessTarget: -3 },
        mapEffect: null,
        corporatePressure: +1,
      },
    ],
  },

  {
    id: 'offshore_relocation',
    title: 'Offshore Factory Relocation',
    category: 'Globalization',
    icon: '🚢',
    description: 'A major manufacturer wants to relocate its Verdanian plant to a country with lower wages and weaker regulations. They will leave if costs are not reduced. Ten thousand jobs are at stake.',
    theoryNote: 'Capital mobility weakens labor and environmental protections everywhere — a race to the bottom in wages and standards. (Gould, Pellow & Schnaiberg 2004)',
    quoteKey: 'labor',
    choices: [
      {
        label: 'Allow relocation without conditions',
        preview: 'Factory leaves. GDP dips short-term. Ecology marginally recovers.',
        effects: { gdp: -4, employment: -8, ecology: +2, happinessTarget: -5 },
        mapEffect: null,
      },
      {
        label: 'Block relocation with legislation',
        preview: 'Jobs saved. Corporation threatens legal challenges. Investment chills.',
        effects: { gdp: -3, employment: +5, happinessTarget: +2 },
        mapEffect: null,
        corporatePressure: +1,
      },
      {
        label: 'Negotiate: tax cuts for staying',
        preview: 'Factory stays. Treasury loses revenue. Sets precedent for future demands.',
        effects: { gdp: -1, employment: +4, equity: -3 },
        mapEffect: null,
        corporatePressure: -1,
      },
    ],
  },

  {
    id: 'river_cleanup',
    title: 'River Pollution Crisis',
    category: 'Environmental Emergency',
    icon: '🌊',
    description: 'Downstream communities are reporting contaminated drinking water linked to upstream industrial runoff. A public health crisis is developing. The implicated company denies liability.',
    theoryNote: 'Environmental Justice: the costs of industrial production are borne disproportionately by those with the least power to resist. (Principles of Environmental Justice 1991)',
    quoteKey: 'factory_poor',
    choices: [
      {
        label: 'Fund full government cleanup',
        preview: 'River recovers. Treasury cost. Polluter pays nothing.',
        effects: { gdp: -3, ecology: +8, equity: +4, happinessTarget: +5 },
        mapEffect: { type: 'pollute_river', amount: -0.4 },
      },
      {
        label: 'Fine the company, require remediation',
        preview: 'Partial cleanup. Company threatens to leave. Justice partially served.',
        effects: { gdp: -2, ecology: +4, equity: +5, happinessTarget: +3 },
        mapEffect: { type: 'pollute_river', amount: -0.2 },
        corporatePressure: +1,
      },
      {
        label: 'Declare it a natural event, take no action',
        preview: 'Community health worsens. Equity collapses. No economic cost.',
        effects: { ecology: -4, equity: -8, happinessTarget: -7 },
        mapEffect: null,
      },
    ],
  },

  {
    id: 'automation_subsidy',
    title: 'Automation Subsidy Program',
    category: 'Labor & Technology',
    icon: '🤖',
    description: 'Tech companies request government subsidies to automate manufacturing. GDP projections are excellent. Labor unions predict the elimination of 15,000 jobs over five years.',
    theoryNote: 'Capital substitutes technology for labor to raise profits — this is the core mechanism of the treadmill, which requires ever-increasing investment per worker. (Gould, Pellow & Schnaiberg 2004)',
    quoteKey: 'automation',
    choices: [
      {
        label: 'Full automation subsidy',
        preview: 'GDP rises sharply. Employment falls. The treadmill accelerates.',
        effects: { gdp: +8, employment: -9, ecology: -3, equity: -4 },
        mapEffect: null,
        corporatePressure: -1,
      },
      {
        label: 'Subsidy tied to worker retraining fund',
        preview: 'Slower growth. Employment protected. Compromise pisses off both sides.',
        effects: { gdp: +3, employment: -2, ecology: -1, equity: +2 },
        mapEffect: null,
      },
      {
        label: 'Reject automation subsidy',
        preview: 'Jobs protected short-term. Companies call Verdania anti-innovation.',
        effects: { gdp: -2, employment: +4, equity: +3, happinessTarget: +1 },
        mapEffect: null,
        corporatePressure: +1,
      },
    ],
  },

  {
    id: 'indigenous_land',
    title: 'Indigenous Land Claim',
    category: 'Indigenous Rights',
    icon: '🏔️',
    description: 'The Verdania Indigenous Council has filed a formal claim to ancestral lands in the west — currently designated for a mining concession. The UN is watching. Corporations have already invested.',
    theoryNote: 'Indigenous sovereignty over ancestral lands is the foundation of food security, cultural survival, and ecological stewardship. (Huambachano 2018; Kimmerer 2013)',
    quoteKey: 'indigenous',
    choices: [
      {
        label: 'Honor the full land claim',
        preview: 'Mining concession cancelled. Equity and ecology improve. GDP hit.',
        effects: { gdp: -5, ecology: +6, equity: +10, happinessTarget: +4 },
        mapEffect: null,
        corporatePressure: +2,
      },
      {
        label: 'Partial recognition — shared governance',
        preview: 'Compromise. Community partially satisfied. Mining continues at reduced scale.',
        effects: { gdp: -1, ecology: +2, equity: +4, happinessTarget: +2 },
        mapEffect: null,
        corporatePressure: +1,
      },
      {
        label: 'Deny claim, allow full mining access',
        preview: 'Mining proceeds. International condemnation. Equity collapses.',
        effects: { gdp: +7, employment: +3, ecology: -8, equity: -12 },
        mapEffect: { type: 'clear_wilderness', newZone: 'INDUS', count: 4 },
        corporatePressure: -1,
      },
    ],
  },

  {
    id: 'toxic_waste_site',
    title: 'Toxic Waste Facility Proposal',
    category: 'Waste Management',
    icon: '☣️',
    description: 'A corporation proposes building a toxic waste processing facility. It must go somewhere. The cheapest sites are near poor communities. The industrial zone is available but more expensive.',
    theoryNote: 'Environmental Justice demands protection from toxic waste disposal for all communities, with no group bearing a disproportionate burden. (Principles of Environmental Justice 1991)',
    quoteKey: 'toxic_waste',
    choices: [
      {
        label: 'Approve site near poor community',
        preview: 'Cheapest option. Health impacts on marginalized residents.',
        effects: { gdp: +4, ecology: -5, equity: -10, happinessTarget: -3 },
        mapEffect: { type: 'place_factory', zone: 'POOR', count: 1 },
        corporatePressure: -1,
      },
      {
        label: 'Require industrial zone placement',
        preview: 'More expensive. Community protected. Corporation accepts under protest.',
        effects: { gdp: +1, ecology: -3, equity: +4 },
        mapEffect: { type: 'place_factory', zone: 'INDUS', count: 1 },
      },
      {
        label: 'Reject facility entirely',
        preview: 'No toxic waste site. Company threatens legal action. Ecology protected.',
        effects: { gdp: -3, ecology: +3, equity: +5, happinessTarget: +2 },
        mapEffect: null,
        corporatePressure: +1,
      },
    ],
  },

  {
    id: 'green_energy',
    title: 'Green Energy Transition Bill',
    category: 'Climate Policy',
    icon: '⚡',
    description: 'A coalition of scientists and youth activists is pushing for a rapid transition to renewable energy. Fossil fuel companies warn it will destroy jobs. The cost is significant.',
    theoryNote: 'Ecological modernization promises green capitalism — but treadmill theory asks whether market mechanisms can overcome the growth imperative. (Gould, Pellow & Schnaiberg 2004)',
    quoteKey: 'green_energy',
    choices: [
      {
        label: 'Full transition — aggressive timeline',
        preview: 'Ecology improves significantly. Short-term GDP and employment pain.',
        effects: { gdp: -5, employment: -3, ecology: +12, happinessTarget: +5 },
        mapEffect: null,
        corporatePressure: +2,
      },
      {
        label: 'Gradual transition with fossil fuel subsidies',
        preview: 'Balanced approach. Neither side is happy. Slow ecological gain.',
        effects: { gdp: -1, ecology: +4, equity: +2, happinessTarget: +1 },
        mapEffect: null,
      },
      {
        label: 'Reject transition, prioritize fossil growth',
        preview: 'Short-term gains. Long-term ecological acceleration.',
        effects: { gdp: +5, employment: +2, ecology: -6 },
        mapEffect: null,
        corporatePressure: -1,
      },
    ],
  },

  {
    id: 'urban_farming',
    title: 'Community Food Sovereignty Program',
    category: 'Food & Agriculture',
    icon: '🌾',
    description: 'A network of poor urban communities requests government support for local food systems. An agribusiness consortium offers to take it over for efficiency. Indigenous food networks want co-management.',
    theoryNote: 'Food sovereignty restores community control over food systems — a counter to industrial extraction that separates people from the land. (Huambachano 2018)',
    quoteKey: 'food_sovereignty',
    choices: [
      {
        label: 'Fund community-controlled food program',
        preview: 'Equity and happiness rise. Small GDP cost. Community resilience built.',
        effects: { gdp: -2, equity: +7, happiness: +3, happinessTarget: +5 },
        mapEffect: null,
      },
      {
        label: 'Hand program to agribusiness',
        preview: 'Efficient but extractive. Community loses control of food supply.',
        effects: { gdp: +3, employment: +1, equity: -5, happinessTarget: -2 },
        mapEffect: null,
        corporatePressure: -1,
      },
      {
        label: 'Co-manage with Indigenous food networks',
        preview: 'Ecological knowledge applied. Strong equity gain. Slow GDP return.',
        effects: { ecology: +4, equity: +8, happiness: +3, happinessTarget: +4 },
        mapEffect: null,
      },
    ],
  },

  {
    id: 'worker_strike',
    title: 'General Workers\' Strike',
    category: 'Labor Rights',
    icon: '✊',
    description: 'Factory workers across Verdania have gone on strike demanding living wages, safety protections, and a voice in environmental decisions. Industrial output has halted. Corporations demand the government intervene.',
    theoryNote: 'Workers and citizens acting collectively represent the primary mechanism for challenging the treadmill — their power as organized labor exceeds their power as individual consumers. (Gould, Pellow & Schnaiberg 2004)',
    quoteKey: 'labor',
    choices: [
      {
        label: 'Negotiate fair settlement with workers',
        preview: 'Wages rise. Companies unhappy. Social stability improves.',
        effects: { gdp: -3, employment: +6, equity: +7, happinessTarget: +6 },
        mapEffect: null,
        corporatePressure: +1,
      },
      {
        label: 'Force workers back with threat of layoffs',
        preview: 'Production resumes. Resentment deepens. Equity damaged.',
        effects: { gdp: +4, employment: -4, equity: -8, happinessTarget: -6 },
        mapEffect: null,
        corporatePressure: -1,
      },
      {
        label: 'Accept all worker demands',
        preview: 'Major equity gain. Several corporations threaten to leave.',
        effects: { gdp: -6, employment: +5, equity: +10, happinessTarget: +7 },
        mapEffect: null,
        corporatePressure: +2,
      },
    ],
  },

  {
    id: 'corporate_tax',
    title: 'Corporate Tax Loophole Review',
    category: 'Economic Policy',
    icon: '🏦',
    description: 'An audit reveals that major corporations have been using legal loopholes to avoid paying taxes, costing Verdania billions in social spending. Corporations threaten to relocate if loopholes are closed.',
    theoryNote: 'The treadmill state prioritizes capital investment over social welfare — closing loopholes threatens the political-economic alliance between state and capital elites. (Gould, Pellow & Schnaiberg 2004)',
    quoteKey: 'corporate_tax',
    choices: [
      {
        label: 'Close the loopholes',
        preview: 'Revenue restored. Equity improves. Corporate backlash inevitable.',
        effects: { gdp: -3, equity: +8, happinessTarget: +5 },
        mapEffect: null,
        corporatePressure: +2,
      },
      {
        label: 'Keep loopholes, negotiate voluntary contributions',
        preview: 'Minimal change. Corporations stay. Nothing is fixed.',
        effects: { gdp: 0, equity: -2, happinessTarget: -1 },
        mapEffect: null,
        corporatePressure: -1,
      },
      {
        label: 'Trade loopholes for environmental concessions',
        preview: 'Ecology improves. Equity not addressed. Creative but limited.',
        effects: { ecology: +5, equity: -2 },
        mapEffect: null,
      },
    ],
  },

  {
    id: 'ecotourism',
    title: 'Ecotourism Development Proposal',
    category: 'Land Use',
    icon: '🌍',
    description: 'Investors want to develop Verdania\'s wilderness for tourism. A luxury resort developer promises to "preserve nature while generating revenue." Community groups want conservation-based tourism they control.',
    theoryNote: '"Nature" packaged for tourist consumption can still serve the treadmill — commodifying wilderness without protecting it. (Cronon 1996)',
    quoteKey: 'wilderness',
    choices: [
      {
        label: 'Approve luxury resort development',
        preview: 'Revenue rises. Wilderness partially converted. Community excluded.',
        effects: { gdp: +6, ecology: -5, equity: -4 },
        mapEffect: { type: 'clear_wilderness', newZone: 'EMPTY', count: 4 },
        corporatePressure: -1,
      },
      {
        label: 'Community-controlled conservation tourism',
        preview: 'Slower growth. Ecology protected. Local communities empowered.',
        effects: { gdp: +2, ecology: +2, equity: +6, happinessTarget: +3 },
        mapEffect: null,
      },
      {
        label: 'Strict conservation — no development',
        preview: 'Maximum ecological protection. No economic benefit.',
        effects: { gdp: -1, ecology: +8, equity: +2, happinessTarget: +2 },
        mapEffect: null,
        corporatePressure: +1,
      },
    ],
  },

  {
    id: 'climate_refugees',
    title: 'Climate Refugee Crisis',
    category: 'Climate Justice',
    icon: '🚶',
    description: 'A neighboring nation has been devastated by climate-related flooding. Tens of thousands of climate refugees are requesting entry into Verdania. Nationalist politicians demand the borders be closed.',
    theoryNote: 'The Bali Principles of Climate Justice recognize that those least responsible for climate change bear its greatest burdens. (Bali Principles 2002)',
    quoteKey: 'equity_win',
    choices: [
      {
        label: 'Open borders — full humanitarian welcome',
        preview: 'Equity rises. Some economic strain. Global standing improves.',
        effects: { gdp: -2, employment: +3, equity: +9, happinessTarget: +3 },
        mapEffect: null,
      },
      {
        label: 'Controlled intake with restrictions',
        preview: 'Partial response. Some refugees accepted. International pressure eases.',
        effects: { gdp: -1, equity: +3, happinessTarget: +1 },
        mapEffect: null,
      },
      {
        label: 'Close borders entirely',
        preview: 'No economic cost. Equity collapses. International condemnation.',
        effects: { equity: -10, happinessTarget: -4 },
        mapEffect: null,
      },
    ],
  },

  {
    id: 'chemical_spill',
    title: 'Industrial Chemical Spill',
    category: 'Environmental Emergency',
    icon: '⚗️',
    description: 'A factory has spilled toxic chemicals into a river that supplies water to three poor communities downstream. The corporation is denying responsibility and threatening to leave Verdania if held liable.',
    theoryNote: 'Environmental Justice mandates that producers be held strictly accountable for harms to communities and ecosystems. (Principles of Environmental Justice 1991)',
    quoteKey: 'factory_poor',
    choices: [
      {
        label: 'Emergency response — fine and mandate cleanup',
        preview: 'Justice served. Corporation furious. Ecology partially restored.',
        effects: { gdp: -3, ecology: +5, equity: +8, happinessTarget: +4 },
        mapEffect: { type: 'pollute_river', amount: -0.3 },
        corporatePressure: +2,
      },
      {
        label: 'Government pays for cleanup, no fine',
        preview: 'Ecology restored but corporation pays nothing. Precedent set.',
        effects: { gdp: -4, ecology: +6, equity: +2, happinessTarget: +1 },
        mapEffect: { type: 'pollute_river', amount: -0.3 },
      },
      {
        label: 'Deny liability, suppress health reports',
        preview: 'No cost to government. Communities suffer. Equity in freefall.',
        effects: { ecology: -5, equity: -12, happinessTarget: -8 },
        mapEffect: null,
        corporatePressure: -1,
      },
    ],
  },

  {
    id: 'environmental_study',
    title: 'Independent Environmental Study',
    category: 'Science & Policy',
    icon: '🔬',
    description: 'A university research team has completed an independent study showing that Verdania\'s industrial zones are causing long-term, irreversible ecological damage. Corporations are pressuring the government to bury the report.',
    theoryNote: 'The treadmill requires the state to marginalize scientific knowledge that threatens capital accumulation. (Gould, Pellow & Schnaiberg 2004)',
    quoteKey: 'factory_general',
    choices: [
      {
        label: 'Publish and implement the findings',
        preview: 'Ecology gains. Corporations furious. Public trust rises.',
        effects: { gdp: -3, ecology: +7, equity: +4, happinessTarget: +6 },
        mapEffect: null,
        corporatePressure: +2,
      },
      {
        label: 'Publish but take no binding action',
        preview: 'Transparency without accountability. Limited change.',
        effects: { ecology: +2, happinessTarget: +2 },
        mapEffect: null,
      },
      {
        label: 'Suppress the report',
        preview: 'GDP unaffected. Public eventually learns the truth. Happiness crashes.',
        effects: { ecology: -3, equity: -4, happinessTarget: -9 },
        mapEffect: null,
        corporatePressure: -1,
      },
    ],
  },

  {
    id: 'carbon_trading',
    title: 'Carbon Trading Scheme',
    category: 'Climate Policy',
    icon: '📈',
    description: 'An international carbon market scheme is proposed — corporations can buy credits to offset emissions rather than reducing them. Environmentalists call it a greenwashing mechanism. Industry calls it pragmatic.',
    theoryNote: 'Market-based solutions may preserve the treadmill\'s growth logic while appearing to address its ecological consequences — ecological modernization\'s core tension. (Gould, Pellow & Schnaiberg 2004)',
    quoteKey: 'green_energy',
    choices: [
      {
        label: 'Adopt carbon trading scheme',
        preview: 'Companies pay to pollute. Minimal real ecological change.',
        effects: { gdp: +3, ecology: -1, equity: -2, happinessTarget: +1 },
        mapEffect: null,
        corporatePressure: -1,
      },
      {
        label: 'Direct emissions regulations instead',
        preview: 'Actual ecological protection. Industry fights it hard.',
        effects: { gdp: -3, ecology: +8, equity: +3 },
        mapEffect: null,
        corporatePressure: +2,
      },
      {
        label: 'Reject both — do nothing',
        preview: 'No economic cost. Treadmill continues unchecked.',
        effects: { ecology: -3 },
        mapEffect: null,
        corporatePressure: -1,
      },
    ],
  },

  // ── Forced Negotiation Card (triggered by corporatePressure >= 2) ──
  {
    id: 'forced_negotiation',
    title: 'Corporate Ultimatum',
    category: 'Corporate Pressure',
    icon: '💼',
    description: 'A coalition of Verdania\'s largest corporations has issued a joint ultimatum: ease regulations and approve pending industrial projects, or they will coordinate capital flight and trigger an economic crisis. There is no "refuse" option this time.',
    theoryNote: '"The state is caught in an alliance with capital — it must balance the accumulation demands of capital with the legitimation demands of its citizens, and capital usually wins." (Gould, Pellow & Schnaiberg 2004)',
    quoteKey: 'factory_general',
    isForcedNegotiation: true,
    choices: [
      {
        label: 'Full compliance — approve all pending projects',
        preview: 'GDP surges. Environmental and equity damage is significant.',
        effects: { gdp: +10, employment: +4, ecology: -10, equity: -8 },
        mapEffect: { type: 'place_factory', zone: 'INDUS', count: 3 },
        corporatePressure: -2,
      },
      {
        label: 'Partial compliance — approve some, regulate others',
        preview: 'Compromise. Some damage. Corporations partially satisfied.',
        effects: { gdp: +5, employment: +2, ecology: -5, equity: -4 },
        mapEffect: { type: 'place_factory', zone: 'INDUS', count: 1 },
        corporatePressure: -1,
      },
      {
        label: 'Refuse all — call their bluff',
        preview: 'High risk. GDP may crater. But integrity holds.',
        effects: { gdp: -8, employment: -5, ecology: +4, equity: +5, happinessTarget: +3 },
        mapEffect: null,
        corporatePressure: +1,
      },
    ],
  },

];
```

---

## `js/game.js`

Main orchestration logic. Reads from `state`, mutates it, and updates the DOM.

```javascript
// ── Entry point ──
function initGame() {
  // Reset state
  state.turn = 1;
  state.gdp = 55;
  state.employment = 50;
  state.ecology = 65;
  state.equity = 60;
  state.happiness = 60;
  state.happinessTarget = 60;
  state.prevMeters = {};
  state.corporatePressure = 0;
  state.gameOver = false;
  state.gameOverReason = '';
  state.policyHistory = [];
  state.currentCard = null;
  state.lastChoice = null;
  initTileState();

  // Build and shuffle deck (exclude forced negotiation — it triggers separately)
  const regularCards = POLICY_CARDS.filter(c => !c.isForcedNegotiation);
  state.policyDeck = shuffleArray(regularCards);

  // Render intro meter list
  renderIntroMeters();

  showScreen('screen-intro');
}

function startGame() {
  showScreen('screen-news');
  renderNewsScreen();
}

// ── Screen navigation ──
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.style.display = 'none');
  const target = document.getElementById(id);
  if (target) target.style.display = 'flex';

  // Side effects per screen
  if (id === 'screen-map') {
    renderMap();
    renderMapLegend();
    renderDashboard('dashboard-meters');
    document.getElementById('map-turn').textContent = state.turn;
  }
}

// ── Turn lifecycle ──
function renderNewsScreen() {
  // Apply auto-tick
  applyAutoTick();
  spreadPollution();

  // Update news
  document.getElementById('news-turn-label').textContent = `TURN ${state.turn} OF 10`;
  const headlines = generateHeadlines();
  const picked = shuffleArray(headlines).slice(0, 3);
  document.getElementById('news-headlines').innerHTML =
    picked.map(h => `<div class="headline-item">${h}</div>`).join('');

  // Render compact meters
  renderDashboard('news-meter-bars', true);

  // Check game over after auto-tick
  const over = checkGameOver();
  if (over.over) {
    setTimeout(() => triggerGameOver(over), 800);
  }
}

function showPolicyCard() {
  // Check if corporate pressure forces a negotiation
  let card;
  if (state.corporatePressure >= 2) {
    card = POLICY_CARDS.find(c => c.isForcedNegotiation);
  } else {
    card = state.policyDeck.pop();
    if (!card) {
      // Reshuffle if deck is empty
      const regularCards = POLICY_CARDS.filter(c => !c.isForcedNegotiation);
      state.policyDeck = shuffleArray(regularCards);
      card = state.policyDeck.pop();
    }
  }
  state.currentCard = card;
  renderPolicyCard(card);
  showScreen('screen-policy');
}

function renderPolicyCard(card) {
  document.getElementById('policy-header').innerHTML = `
    <div class="policy-category">${card.icon} ${card.category}</div>
    <div class="policy-title">${card.title}</div>
  `;
  document.getElementById('policy-body').textContent = card.description;
  document.getElementById('policy-theory').textContent = card.theoryNote;

  const choicesEl = document.getElementById('policy-choices');
  choicesEl.innerHTML = '<div class="choices-heading">Your Options:</div>';
  card.choices.forEach((choice, i) => {
    const effectsHtml = Object.entries(choice.effects).map(([key, delta]) => {
      if (key === 'happinessTarget') return '';
      const cls = delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral';
      const sign = delta > 0 ? '+' : '';
      const label = METERS.find(m => m.key === key)?.label || key;
      return `<span class="effect-badge ${cls}">${label} ${sign}${delta}</span>`;
    }).filter(Boolean).join('');

    const btn = document.createElement('button');
    btn.className = 'btn-choice';
    btn.setAttribute('aria-label', choice.label);
    btn.innerHTML = `
      <span class="choice-label">${String.fromCharCode(65 + i)}) ${choice.label}</span>
      <span class="choice-preview">${choice.preview}</span>
      <div class="choice-effects">${effectsHtml}</div>
    `;
    btn.onclick = () => applyChoice(i);
    choicesEl.appendChild(btn);
  });
}

function applyChoice(choiceIndex) {
  const card = state.currentCard;
  const choice = card.choices[choiceIndex];
  state.lastChoice = choice;

  // Store prev meters for consequence display
  state.prevMeters = {
    gdp: state.gdp,
    employment: state.employment,
    ecology: state.ecology,
    equity: state.equity,
    happiness: state.happiness,
  };

  // Apply meter effects
  applyEffects(choice.effects);

  // Apply map effect
  if (choice.mapEffect) {
    applyMapEffect(choice.mapEffect);
  }

  // Apply corporate pressure change
  if (typeof choice.corporatePressure === 'number') {
    state.corporatePressure = Math.max(0, state.corporatePressure + choice.corporatePressure);
  }

  // Log
  state.policyHistory.push({ turn: state.turn, card: card.id, choice: choiceIndex });

  // Render consequence screen
  renderConsequenceScreen(card, choice);
  showScreen('screen-consequence');
}

function renderConsequenceScreen(card, choice) {
  document.getElementById('consequence-summary').textContent =
    `You chose: "${choice.label}". ${choice.preview}`;

  // Meter changes
  const metersEl = document.getElementById('consequence-meters');
  metersEl.innerHTML = METERS.map(m => {
    const prev = state.prevMeters[m.key] ?? 0;
    const curr = state[m.key];
    const delta = curr - prev;
    const cls = delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral';
    const sign = delta > 0 ? '+' : '';
    const changeStr = delta !== 0 ? `${sign}${delta}` : '—';
    return `
      <div class="consequence-meter-row">
        <span>${m.icon} ${m.label}</span>
        <span>${prev} → <strong>${curr}</strong></span>
        <span class="consequence-change ${cls}">${changeStr}</span>
      </div>
    `;
  }).join('');

  // Theory quote
  const quoteKey = choice.quoteKey || card.quoteKey || 'treadmill_tick';
  document.getElementById('consequence-quote').textContent = QUOTES[quoteKey] || '';
}

function nextTurn() {
  const over = checkGameOver();
  if (over.over) {
    triggerGameOver(over);
    return;
  }
  if (state.turn >= 10) {
    showEndScreen();
    return;
  }
  state.turn++;
  renderNewsScreen();
  showScreen('screen-news');
}

// ── Dashboard rendering ──
function renderDashboard(containerId, compact = false) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = METERS.map(m => {
    const val = state[m.key];
    const prev = state.prevMeters?.[m.key] ?? val;
    const delta = val - prev;
    const trend = delta > 0 ? '↑' : delta < 0 ? '↓' : '→';
    const trendCls = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
    const danger = val <= 20 ? 'danger' : '';
    return `
      <div class="meter-row">
        <div class="meter-label-row">
          <span class="meter-label">${m.icon} ${m.label}</span>
          <span>
            <span class="meter-value">${val}</span>
            <span class="meter-trend ${trendCls}" aria-label="${delta > 0 ? 'rising' : delta < 0 ? 'falling' : 'stable'}">${trend}</span>
          </span>
        </div>
        <div class="meter-bar ${danger}" aria-label="${m.label}: ${val} out of 100">
          <div class="meter-fill" style="width:${val}%; background:${m.color}"></div>
          <span class="meter-warning-icon">⚠</span>
        </div>
      </div>
    `;
  }).join('');
}

// ── Intro meter list ──
function renderIntroMeters() {
  const el = document.getElementById('intro-meters');
  if (!el) return;
  const descriptions = {
    gdp:        'Auto-grows each turn — the treadmill in motion',
    employment: 'Can diverge from GDP when corporations automate',
    ecology:    'Auto-declines each turn — growth requires ecological withdrawal',
    equity:     'Who bears the costs of development?',
    happiness:  'Lags behind policy — slow to rise, slow to fall',
  };
  el.innerHTML = `<div class="intro-meter-list">` +
    METERS.map(m => `
      <div class="intro-meter-item">
        <span class="intro-meter-dot" style="background:${m.color}"></span>
        <span>${m.icon} <strong>${m.label}</strong> — <span class="intro-meter-desc">${descriptions[m.key]}</span></span>
      </div>
    `).join('') + `</div>`;
}

// ── End screen ──
function triggerGameOver(over) {
  state.gameOver = true;
  state.gameOverReason = over.reason;
  showEndScreen(over.message);
}

function showEndScreen(gameOverMessage = null) {
  const outcome = gameOverMessage ? 'collapse' : getEndOutcome();
  const outcomes = {
    sustainable: {
      icon: '🌿',
      title: 'SUSTAINABLE VERDANIA',
      message: 'You proved that growth and justice can coexist — but only through constant, active resistance to the treadmill\'s logic. This is not the norm. It is the exception.',
    },
    tension: {
      icon: '⚖️',
      title: 'A NATION IN TENSION',
      message: 'Verdania survives, but unevenly. Some communities bore the burden so others could prosper. The treadmill slowed — it did not stop.',
    },
    collapse: {
      icon: '💀',
      title: 'THE TREADMILL WINS',
      message: gameOverMessage || 'The logic of endless growth consumed Verdania. This is not a metaphor — it is the theory made real. (Schnaiberg 1980)',
    },
  };

  const o = outcomes[outcome];
  document.getElementById('end-icon').textContent = o.icon;
  document.getElementById('end-title').textContent = o.title;
  document.getElementById('end-message').textContent = o.message;

  // Report card
  document.getElementById('end-report').innerHTML = `
    <h3>Final Report Card</h3>
    ${METERS.map(m => {
      const val = state[m.key];
      const color = val >= 50 ? 'var(--positive)' : val >= 25 ? 'var(--accent-amber)' : 'var(--negative)';
      return `
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:12px;">
          <span>${m.icon} ${m.label}</span>
          <strong style="color:${color}">${val}/100</strong>
        </div>
      `;
    }).join('')}
  `;

  showScreen('screen-end');
}

// ── Bootstrap ──
window.addEventListener('DOMContentLoaded', initGame);
```

---

## Suggested Build Order

Work through these steps one at a time. Test each before moving to the next.

1. **File scaffold** — create folder structure, all empty files, link CSS and JS in `index.html`
2. **CSS variables + reset** — `main.css` with all variables, body styling, screen base
3. **Screen navigation** — hardcode content in all 6 screens, get `showScreen()` working
4. **State + intro screen** — implement `state.js`, `initGame()`, render intro meters
5. **Canvas map** — implement `map.js`, render `BASE_MAP` with correct colors and pixel grid
6. **Dashboard meters** — `renderDashboard()` reading from state, with bars and trend arrows
7. **News screen** — `renderNewsScreen()`, auto-tick, `generateHeadlines()` from `headlines.js`
8. **Policy card screen** — 3 sample cards in `cards.js`, full `renderPolicyCard()` and `applyChoice()`
9. **Consequence screen** — `renderConsequenceScreen()`, meter delta display, theory quotes
10. **`nextTurn()` loop** — wire the full turn cycle end-to-end
11. **Map effects** — `applyMapEffect()`, pollution spread, `spreadPollution()`, visible tile changes
12. **All 18 policy cards** — fill out `cards.js` with complete deck
13. **End screen** — `showEndScreen()`, `checkGameOver()`, outcome logic
14. **Corporate pressure mechanic** — forced negotiation card trigger
15. **Polish** — pixel borders, pulse animations, font sizes, mobile responsiveness
16. **Balance playtest** — adjust delta values so game is challenging but winnable in roughly 1 in 3 playthroughs

---

## Balance Notes

- The auto-tick (GDP +3, Ecology −2) must feel relentless — players should notice the treadmill even when making "good" choices
- No choice should be free: the best ecological choice should cost GDP or happiness
- Placing factories in poor zones should feel tempting (highest numbers) but visually disturbing on the map
- Happiness as a lagging meter should create deferred crises — fine at Turn 5, crisis at Turn 7
- The game is intentionally hard to "win" cleanly. That is the point.

---

*Grounded in: Gould, Pellow & Schnaiberg (2004); Principles of Environmental Justice (1991); Bali Principles of Climate Justice (2002); Cronon (1996); Kimmerer (2013); Huambachano (2018); Pauly (2009); Jorgenson et al. (2016)*
