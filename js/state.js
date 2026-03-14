// Zone keys POOR/RICH kept for logic; display names use income framing
const ZONES = {
  WILD:  { name: 'Wilderness',           color: '#3a6b47' },
  INDUS: { name: 'Industrial Zone',      color: '#6b4f2a' },
  POOR:  { name: 'Low-income community', color: '#c4703a' },
  RICH:  { name: 'High-income community', color: '#4a7ab5' },
  INDIG: { name: 'Indigenous Land',      color: '#6b4a8c' },
  RIVER: { name: 'River / Coast',        color: '#2a8c9c' },
  FARM:  { name: 'Farmland',             color: '#9cb84a' },
  EMPTY: { name: 'Urban / Empty',        color: '#888880' },
  FACT:  { name: 'Factory',              color: '#444438' },
  POLL:  { name: 'Pollution',   color: '#5a5040' },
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
  { key: 'gdp',                   label: 'Economic Growth',        color: 'var(--meter-gdp)',    icon: '💰' },
  { key: 'ecology',               label: 'Ecological Health',      color: 'var(--meter-eco)',   icon: '🌿' },
  { key: 'equity',                label: 'Equity',                 color: 'var(--meter-equity)', icon: '⚖️' },
  { key: 'satisfactionLowIncome', label: 'Low-income community',  color: 'var(--meter-happy)', icon: '🏘️' },
  { key: 'satisfactionHighIncome',  label: 'High-income community', color: 'var(--meter-happy2)', icon: '🏔️' },
];

const state = {
  turn: 1,
  gdp: 55,
  ecology: 65,
  equity: 60,
  satisfactionLowIncome: 60,
  satisfactionHighIncome: 60,
  satisfactionLowIncomeTarget: 60,
  satisfactionHighIncomeTarget: 60,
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
  state.gdp     = clamp(state.gdp + 5);
  state.ecology = clamp(state.ecology - 4);
  state.satisfactionLowIncome = clamp(drift(state.satisfactionLowIncome, state.satisfactionLowIncomeTarget, 3));
  state.satisfactionHighIncome  = clamp(drift(state.satisfactionHighIncome, state.satisfactionHighIncomeTarget, 3));
}

function applyEffects(effects) {
  for (const [key, delta] of Object.entries(effects)) {
    if (key === 'satisfactionLowIncomeTarget' || key === 'satisfactionHighIncomeTarget') {
      state[key] = clamp(state[key] + delta);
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
        state.tileState[r][c].pollution = Math.min(1, state.tileState[r][c].pollution + 0.14);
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
    satisfactionLowIncome: 'Low-income community unrest has brought down the government.',
    satisfactionHighIncome:  'High-income community withdrawal of support has toppled the government.',
    gdp:                   'The economy has entered total collapse.',
  };
  for (const key of Object.keys(reasons)) {
    if (state[key] <= 0) return { over: true, reason: key, message: reasons[key] };
  }
  return { over: false };
}

function getEndOutcome() {
  const vals = [state.gdp, state.ecology, state.equity, state.satisfactionLowIncome, state.satisfactionHighIncome];
  const min = Math.min(...vals);
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  if (avg >= 55 && min >= 30) return 'sustainable';
  if (avg >= 35) return 'tension';
  return 'collapse';
}

function getEmergency() {
  if (state.satisfactionLowIncome <= EMERGENCY_THRESHOLD && state.satisfactionLowIncome > 0) {
    return { metricKey: 'satisfactionLowIncome', message: 'Low-income community is critically low. Protests are rising. Address the crisis or proceed to this turn\'s policy.', label: 'Low-income community' };
  }
  if (state.satisfactionHighIncome <= EMERGENCY_THRESHOLD && state.satisfactionHighIncome > 0) {
    return { metricKey: 'satisfactionHighIncome', message: 'High-income community is critically low. Key backers are withdrawing support. Address the crisis or proceed to this turn\'s policy.', label: 'High-income community' };
  }
  if (state.ecology <= EMERGENCY_THRESHOLD && state.ecology > 0) {
    return { metricKey: 'ecology', message: 'Ecological health has reached a critical level. Scientists warn of irreversible damage. Address the crisis or proceed to this turn\'s policy.', label: 'Ecological health' };
  }
  if (state.equity <= EMERGENCY_THRESHOLD && state.equity > 0) {
    return { metricKey: 'equity', message: 'Equity has collapsed. Social unrest is spreading. Address the crisis or proceed to this turn\'s policy.', label: 'Equity' };
  }
  if (state.gdp <= EMERGENCY_THRESHOLD && state.gdp > 0) {
    return { metricKey: 'gdp', message: 'Economic growth is in freefall. Investors are fleeing. Address the crisis or proceed to this turn\'s policy.', label: 'Economic Growth' };
  }
  return null;
}
