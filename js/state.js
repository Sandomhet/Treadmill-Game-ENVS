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

const METERS = [
  { key: 'gdp',        label: 'GDP / Growth',      color: 'var(--meter-gdp)',    icon: '💰' },
  { key: 'employment', label: 'Employment',         color: 'var(--meter-employ)', icon: '👷' },
  { key: 'ecology',    label: 'Ecological Health',  color: 'var(--meter-eco)',    icon: '🌿' },
  { key: 'equity',     label: 'Equity',             color: 'var(--meter-equity)', icon: '⚖️' },
  { key: 'happiness',  label: 'Happiness',          color: 'var(--meter-happy)',  icon: '😊' },
];

const state = {
  turn: 1,
  gdp: 55,
  employment: 50,
  ecology: 65,
  equity: 60,
  happiness: 60,
  happinessTarget: 60,
  prevMeters: {},
  tileState: [],
  factoryLocations: [],
  corporatePressure: 0,
  policyDeck: [],
  currentCard: null,
  lastChoice: null,
  gameOver: false,
  gameOverReason: '',
  policyHistory: [],
};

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
