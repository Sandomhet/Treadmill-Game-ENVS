const ZONES = {
  WI:  { name: 'Wilderness',           color: '#4a9c3a' },
  RV:  { name: 'River / Coast',        color: '#1a7a9a' },
  IN:  { name: 'Farmland',             color: '#a8cc30' },
  IG:  { name: 'Indigenous Land',      color: '#c8a030' },
  FA:  { name: 'Factory (built)',      color: '#585850' },
  PO:  { name: 'Low-income Community',       color: '#c87830' },
  RH:  { name: 'High-income Community',    color: '#3858c8' },
  IND: { name: 'Industrial Zone',      color: '#888878' },
  PK:  { name: 'Park',                 color: '#3a8c28' },
  PL:  { name: 'Pollution',             color: '#686050' },
  EM:  { name: 'Empty',        color: '#686858' },
};

const BASE_MAP = [
  ['IG','IG','IG','WI','WI','WI','WI','WI','WI','WI','RH','RH','RH','RH','RH','EM','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['IG','IG','WI','WI','WI','WI','WI','RV','WI','WI','WI','RH','RH','RH','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['IG','WI','WI','WI','WI','WI','RV','RV','RV','WI','WI','RH','RH','EM','EM','EM','IND','IND','IND','EM','EM','EM','EM','EM'],
  ['IG','WI','WI','WI','WI','RV','RV','RV','WI','WI','EM','EM','EM','EM','EM','IND','IND','IND','IND','IND','EM','EM','EM','EM'],
  ['WI','WI','WI','WI','RV','RV','WI','WI','WI','EM','EM','EM','EM','EM','EM','IND','IND','IND','IND','EM','EM','EM','EM','EM'],
  ['WI','WI','WI','RV','RV','WI','WI','EM','EM','EM','EM','PO','PO','PO','PO','PO','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['WI','WI','PK','RV','WI','WI','WI','EM','EM','PO','PO','PO','PO','PO','PO','PO','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['WI','WI','WI','WI','WI','EM','EM','PO','PO','PO','PO','PO','PO','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['WI','WI','WI','WI','EM','EM','FA','FA','PO','PO','PO','PO','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['WI','WI','WI','EM','EM','FA','FA','FA','PO','PO','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['WI','WI','EM','EM','PL','PL','FA','FA','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['WI','EM','EM','PL','PL','PL','FA','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['EM','EM','PL','PL','PL','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['EM','RV','RV','PL','EM','EM','EM','EM','EM','IN','IN','IN','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['RV','RV','RV','RV','EM','EM','EM','EM','IN','IN','IN','IN','IN','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM','EM'],
  ['RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV'],
  ['RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV'],
  ['RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV','RV'],
];

const METERS = [
  { key: 'gdp',      label: 'Economic Growth',        color: 'var(--meter-gdp)',    icon: '💰' },
  { key: 'ecology',  label: 'Environmental Health',      color: 'var(--meter-eco)',   icon: '🌿' },
  { key: 'equity',   label: 'Social Equity',                 color: 'var(--meter-equity)', icon: '⚖️' },
  { key: 'poor',     label: 'Low-income community satisfaction',  color: 'var(--meter-happy)', icon: '🏘️' },
  { key: 'rich',     label: 'High-income community satisfaction', color: 'var(--meter-happy2)', icon: '🏔️' },
];

const state = {
  turn: 1,
  phase: 'turn',
  actionPoints: 2,
  gdp: 40,
  ecology: 70,
  equity: 60,
  poor: 60,
  rich: 60,
  poorTarget: 60,
  richTarget: 60,
  prevMeters: {},
  tileState: [],
  factoryLocations: [],
  hoveredCol: -1,
  hoveredRow: -1,
  selectedTile: null,
  tileMenuClientX: null,
  tileMenuClientY: null,
  corporatePressure: 0,
  policyDeck: [],
  currentCard: null,
  lastChoice: null,
  selectedChoiceIndex: null,
  gameOver: false,
  gameOverReason: '',
  policyResolvedThisTurn: false,
  policyHistory: [],
  turnActionsTaken: [],
  runObjectives: [],
  scoreStars: 0,
  projectedRisk: [],
  lastTurnSummary: null,
  turnStartMeters: null,
  turnNotice: '',
  crisisOccurred: false,
  crisisEvents: [],
  metricLows: {
    gdp: 100,
    ecology: 100,
    equity: 100,
    poor: 100,
    rich: 100,
  },
  emergency: null,  // { metricKey, message } when a metric is critically low
};

const EMERGENCY_THRESHOLD = 25;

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
  state.gdp     = clamp(state.gdp + 5, 0, 999);
  state.ecology = clamp(state.ecology - 4);
  state.poor = clamp(drift(state.poor, state.poorTarget, 3));
  state.rich  = clamp(drift(state.rich, state.richTarget, 3));
}

function applyEffects(effects) {
  for (const [key, delta] of Object.entries(effects)) {
    if (key === 'poorTarget' || key === 'richTarget') {
      state[key] = clamp(state[key] + delta);
    } else if (key === 'gdp') {
      state[key] = clamp(state[key] + delta, 0, 999);
    } else if (key in state) {
      state[key] = clamp(state[key] + delta);
    }
  }
}

function initTileState() {
  const basePollutionByZone = {
    FA: 0.35,
    IND: 0.22,
    PL: 0.6,
    RV: 0.08,
    EM: 0.05,
    PO: 0.12,
    RH: 0.06,
  };

  state.tileState = BASE_MAP.map((row, r) =>
    row.map((zone, c) => {
      const base = basePollutionByZone[zone] || 0.02;
      const variation = ((r * 17 + c * 31) % 7) / 100;
      return { zone, pollution: Math.min(1, base + variation) };
    }),
  );

  state.factoryLocations = [];
  for (let row = 0; row < state.tileState.length; row++) {
    for (let col = 0; col < state.tileState[row].length; col++) {
      if (state.tileState[row][col].zone === 'FA') {
        state.factoryLocations.push({ row, col });
      }
    }
  }
}

function spreadPollution() {
  const rows = state.tileState.length;
  const cols = state.tileState[0].length;
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
  for (const { row, col } of state.factoryLocations) {
    for (const [dr, dc] of dirs) {
      const r = row + dr, c = col + dc;
      if (r >= 0 && r < rows && c >= 0 && c < cols) {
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
    ecology:               'Treadmill\'s ecosystems have collapsed.',
    equity:                'Social inequality has sparked mass uprising.',
    poor: 'Low-income community unrest has brought down the government.',
    rich:  'High-income community withdrawal of support has toppled the government.',
    gdp:                   'The economy has entered total collapse.',
  };
  for (const key of Object.keys(reasons)) {
    if (state[key] <= 0) return { over: true, reason: key, message: reasons[key] };
  }
  return { over: false };
}

function getEndOutcome() {
  const vals = [state.gdp, state.ecology, state.equity, state.poor, state.rich];
  const min = Math.min(...vals);
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  if (avg >= 55 && min >= 30) return 'sustainable';
  if (avg >= 35) return 'tension';
  return 'collapse';
}

function getEmergency() {
  if (state.poor <= EMERGENCY_THRESHOLD && state.poor > 0) {
    return { metricKey: 'poor', message: 'Low-income community is critically low. Protests are rising. Address the crisis or proceed to this turn\'s policy.', label: 'Low-income community' };
  }
  if (state.rich <= EMERGENCY_THRESHOLD && state.rich > 0) {
    return { metricKey: 'rich', message: 'High-income community is critically low. Key backers are withdrawing support. Address the crisis or proceed to this turn\'s policy.', label: 'High-income community' };
  }
  if (state.ecology <= EMERGENCY_THRESHOLD && state.ecology > 0) {
    return { metricKey: 'ecology', message: 'Environmental health has reached a critical level. Scientists warn of irreversible damage. Address the crisis or proceed to this turn\'s policy.', label: 'Environmental health' };
  }
  if (state.equity <= EMERGENCY_THRESHOLD && state.equity > 0) {
    return { metricKey: 'equity', message: 'Social Equity has collapsed. Social unrest is spreading. Address the crisis or proceed to this turn\'s policy.', label: 'Social Equity' };
  }
  if (state.gdp <= EMERGENCY_THRESHOLD && state.gdp > 0) {
    return { metricKey: 'gdp', message: 'Economic growth is in freefall. Investors are fleeing. Address the crisis or proceed to this turn\'s policy.', label: 'Economic Growth' };
  }
  return null;
}
