const TURN_LIMIT = 10;
const TURN_ACTION_POINTS = 2;

const RUN_OBJECTIVE_DEFS = [
  {
    id: 'economy_100',
    label: 'Reach Economic Growth 100',
    progressText: (s) => `Economic Growth: ${s.gdp}/100`,
    evaluate: (s) => s.gdp >= 100,
  },
  {
    id: 'eco_above_50',
    label: 'Keep Environmental Health above 50',
    progressText: (s) => `Environmental Health: ${s.ecology} (>50)`,
    evaluate: (s) => s.ecology > 50,
  },
  {
    id: 'satisfaction_floor',
    label: 'Keep both community satisfaction meters above 50',
    progressText: (s) => `Low-income: ${s.poor}/50 | High-income: ${s.rich}/50`,
    evaluate: (s) => s.poor > 50 && s.rich > 50,
  },
];

const TILE_ACTIONS = [
  {
    id: 'build_factory',
    label: 'Build Factory',
    cost: 1,
    preview: 'Industrial expansion. High growth, high ecological cost.',
    effects: { gdp: +7, ecology: -6, equity: -4, poorTarget: -2 },
    isTileEligible: (tile, row, col) => {
      if (!['EM', 'IND'].includes(tile.zone)) return false;
      const info = getNeighborhoodInfo(row, col);
      return info.riverNeighbors < 2;
    },
  },
  {
    id: 'build_park',
    label: 'Build Park',
    cost: 1,
    preview: 'Public green space. Improves ecology and equity.',
    effects: { gdp: -2, ecology: +5, equity: +3, poorTarget: +2, richTarget: +1 },
    isTileEligible: (tile) => ['EM', 'WI', 'PL', 'IND'].includes(tile.zone),
  },
  {
    id: 'build_low_house',
    label: 'Build Low-income House',
    cost: 1,
    preview: 'Affordable housing and services for low-income communities.',
    effects: { gdp: +2, equity: +3, poorTarget: +5 },
    isTileEligible: (tile, row, col) => {
      if (tile.zone !== 'EM') return false;
      const community = getCommunityType(row, col);
      return community !== 'high';
    },
  },
  {
    id: 'build_high_house',
    label: 'Build High-income House',
    cost: 1,
    preview: 'High-income district expansion, with moderate inequality pressure.',
    effects: { gdp: +3, equity: -1, richTarget: +5 },
    isTileEligible: (tile, row, col) => {
      if (tile.zone !== 'EM') return false;
      const community = getCommunityType(row, col);
      return community !== 'low';
    },
  },
  {
    id: 'clean_area',
    label: 'Clean Area (Gov Budget)',
    cost: 1,
    preview: 'Environmental remediation around the selected tile.',
    effects: { gdp: -2, ecology: +5 },
    isTileEligible: (tile) => tile.pollution >= 0.08 || ['FA', 'IND', 'PL', 'RV'].includes(tile.zone),
  },
];

const RISK_LABELS = {
  gdp: 'Economic Growth',
  ecology: 'Environmental Health',
  equity: 'Social Equity',
  poor: 'Low-income community',
  rich: 'High-income community',
};

function initGame() {
  state.turn = 1;
  state.phase = 'turn';
  state.actionPoints = TURN_ACTION_POINTS;
  state.gdp = 40;
  state.ecology = 70;
  state.equity = 60;
  state.poor = 60;
  state.rich = 60;
  state.poorTarget = 60;
  state.richTarget = 60;
  state.prevMeters = {};
  state.turnStartMeters = null;
  state.corporatePressure = 0;
  state.gameOver = false;
  state.gameOverReason = '';
  state.policyResolvedThisTurn = false;
  state.policyHistory = [];
  state.currentCard = null;
  state.lastChoice = null;
  state.selectedChoiceIndex = null;
  state.selectedTile = null;
  state.tileMenuClientX = null;
  state.tileMenuClientY = null;
  state.turnActionsTaken = [];
  state.projectedRisk = [];
  state.scoreStars = 0;
  state.lastTurnSummary = null;
  state.turnNotice = '';
  state.crisisOccurred = false;
  state.crisisEvents = [];
  state.metricLows = {
    gdp: state.gdp,
    ecology: state.ecology,
    equity: state.equity,
    poor: state.poor,
    rich: state.rich,
  };
  state.runObjectives = RUN_OBJECTIVE_DEFS.map((def) => ({ id: def.id, label: def.label }));

  initTileState();

  const regularCards = POLICY_CARDS.filter((c) => !c.isForcedNegotiation);
  state.policyDeck = shuffleArray(regularCards);

  renderIntroMeters();
  renderObjectives('intro-objectives', false);
  showScreen('screen-intro');
}

function startGame() {
  startTurn();
}

function getNextPolicyCard() {
  if (state.corporatePressure >= 2) {
    return POLICY_CARDS.find((c) => c.isForcedNegotiation);
  }

  let card = state.policyDeck.pop();
  if (!card) {
    const regularCards = POLICY_CARDS.filter((c) => !c.isForcedNegotiation);
    state.policyDeck = shuffleArray(regularCards);
    card = state.policyDeck.pop();
  }
  return card;
}

function startTurn() {
  state.phase = 'turn';
  state.actionPoints = TURN_ACTION_POINTS;
  state.policyResolvedThisTurn = false;
  state.turnActionsTaken = [];
  state.selectedTile = null;
  state.tileMenuClientX = null;
  state.tileMenuClientY = null;
  state.selectedChoiceIndex = null;
  state.projectedRisk = [];
  state.turnNotice = '';
  state.currentCard = getNextPolicyCard();

  applyAutoTick();
  spreadPollution();
  state.turnStartMeters = getMeterSnapshot();
  recordCrisisEvents('turn_start');

  const over = checkGameOver();
  if (over.over) {
    triggerGameOver(over);
    return;
  }

  showScreen('screen-board');
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach((screen) => {
    screen.style.display = 'none';
  });

  const target = document.getElementById(id);
  if (target) target.style.display = 'flex';

  if (id === 'screen-board') {
    renderBoard();
  }
}

function getMeterSnapshot() {
  return {
    gdp: state.gdp,
    ecology: state.ecology,
    equity: state.equity,
    poor: state.poor,
    rich: state.rich,
    poorTarget: state.poorTarget,
    richTarget: state.richTarget,
  };
}

function getMeterDelta(fromSnapshot, toSnapshot = getMeterSnapshot()) {
  if (!fromSnapshot) return {};
  const keys = ['gdp', 'ecology', 'equity', 'poor', 'rich'];
  return keys.reduce((acc, key) => {
    acc[key] = (toSnapshot[key] ?? 0) - (fromSnapshot[key] ?? 0);
    return acc;
  }, {});
}

function updateMetricLows() {
  ['gdp', 'ecology', 'equity', 'poor', 'rich'].forEach((key) => {
    state.metricLows[key] = Math.min(state.metricLows[key], state[key]);
  });
}

function recordCrisisEvents(context) {
  updateMetricLows();

  ['gdp', 'ecology', 'equity', 'poor', 'rich'].forEach((key) => {
    if (state[key] > EMERGENCY_THRESHOLD) return;
    const exists = state.crisisEvents.some(
      (event) => event.turn === state.turn && event.metricKey === key,
    );
    if (!exists) {
      state.crisisEvents.push({ turn: state.turn, metricKey: key, value: state[key], context });
    }
  });

  state.crisisOccurred = state.crisisEvents.length > 0;
}

function formatDeltaLine(delta) {
  const labels = {
    gdp: 'GDP',
    ecology: 'Ecology',
    equity: 'Equity',
    poor: 'Low-income',
    rich: 'High-income',
  };

  const parts = Object.entries(delta)
    .filter(([, value]) => value !== 0)
    .map(([key, value]) => `${labels[key]} ${value > 0 ? '+' : ''}${value}`);

  return parts.length ? parts.join(' | ') : 'No meter shifts from player actions.';
}

function finalizeTurnSummary() {
  const delta = getMeterDelta(state.turnStartMeters);
  const actions = state.turnActionsTaken.length
    ? state.turnActionsTaken.join(', ')
    : 'No actions recorded';

  state.lastTurnSummary = {
    title: `Turn ${state.turn} Complete`,
    body: `${actions}. ${formatDeltaLine(delta)}`,
  };
}

function getObjectiveDef(id) {
  return RUN_OBJECTIVE_DEFS.find((def) => def.id === id);
}

function evaluateObjectives(snapshot = state) {
  return state.runObjectives.map((objective) => {
    const def = getObjectiveDef(objective.id);
    return {
      ...objective,
      completed: def ? def.evaluate(snapshot) : false,
      progress: def ? def.progressText(snapshot) : '',
    };
  });
}

function renderObjectives(containerId, includeProgress = true) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const objectives = evaluateObjectives();
  el.innerHTML = objectives
    .map((objective) => {
      const cls = objective.completed ? 'done' : 'open';
      const icon = objective.completed ? '✓' : '•';
      const progress = includeProgress ? `<div class="objective-progress">${objective.progress}</div>` : '';
      return `
        <div class="objective-item ${cls}">
          <div class="objective-label">${icon} ${objective.label}</div>
        </div>
      `;
    })
    .join('');
}

function renderTurnStatus() {
  const turnLabel = document.getElementById('turn-label');
  const apLabel = document.getElementById('action-points-label');
  const policyLabel = document.getElementById('policy-status-label');
  const mapTurn = document.getElementById('map-turn');
  const endTurnBtn = document.getElementById('board-end-turn-btn');

  if (turnLabel) turnLabel.textContent = `${state.turn} / ${TURN_LIMIT}`;
  if (apLabel) apLabel.textContent = String(state.actionPoints);
  if (policyLabel) policyLabel.textContent = state.policyResolvedThisTurn ? 'RESOLVED' : 'PENDING';
  if (mapTurn) mapTurn.textContent = state.turn;

  if (endTurnBtn) {
    const canEnd = state.policyResolvedThisTurn;
    endTurnBtn.disabled = !canEnd;
    if (!canEnd) {
      endTurnBtn.textContent = 'DECIDE POLICY TO END TURN';
    } else if (state.actionPoints > 0) {
      endTurnBtn.textContent = `END TURN EARLY (${state.actionPoints} AP LEFT) →`;
    } else {
      endTurnBtn.textContent = 'END TURN →';
    }
  }
}

function renderTurnSummaryStrip() {
  const el = document.getElementById('turn-summary-strip');
  if (!el) return;

  el.classList.remove('warning');

  if (state.turnNotice) {
    el.textContent = state.turnNotice;
    el.classList.add('warning');
    return;
  }

  if (state.lastTurnSummary) {
    el.innerHTML = `<strong>${state.lastTurnSummary.title}:</strong> ${state.lastTurnSummary.body}`;
    return;
  }

  el.textContent = 'Select a tile, spend action points on valid map actions, and resolve one policy before ending the turn.';
}

function renderBoard() {
  renderTurnStatus();
  renderTurnSummaryStrip();
  renderObjectives('board-objectives', true);
  renderDashboard('board-meters');
  renderPolicyPanel();
  renderMapActionInfo();
  renderTileActionMenu();
  renderMap();
  renderMapLegend();
}

function getNeighborTiles(row, col, radius = 1) {
  const tiles = [];
  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= MAP_ROWS || c < 0 || c >= MAP_COLS) continue;
      tiles.push({ row: r, col: c, tile: state.tileState[r][c] });
    }
  }
  return tiles;
}

function getNeighborhoodInfo(row, col) {
  const neighbors = getNeighborTiles(row, col, 1);
  let lowIncomeNeighbors = 0;
  let highIncomeNeighbors = 0;
  let riverNeighbors = 0;

  neighbors.forEach(({ tile }) => {
    if (tile.zone === 'PO') lowIncomeNeighbors += 1;
    if (tile.zone === 'RH') highIncomeNeighbors += 1;
    if (tile.zone === 'RV') riverNeighbors += 1;
  });

  return { lowIncomeNeighbors, highIncomeNeighbors, riverNeighbors };
}

function getCommunityType(row, col) {
  const info = getNeighborhoodInfo(row, col);
  if (info.highIncomeNeighbors >= 2 && info.highIncomeNeighbors > info.lowIncomeNeighbors) {
    return 'high';
  }
  if (info.lowIncomeNeighbors >= 2 && info.lowIncomeNeighbors > info.highIncomeNeighbors) {
    return 'low';
  }
  if (info.highIncomeNeighbors > 0 && info.lowIncomeNeighbors > 0) {
    return 'mixed';
  }
  return 'neutral';
}

function getCommunityTypeLabel(row, col) {
  const type = getCommunityType(row, col);
  if (type === 'high') return 'High-income district';
  if (type === 'low') return 'Low-income district';
  if (type === 'mixed') return 'Mixed district';
  return 'Frontier district';
}

function getEligibleTileActions(tile, row, col) {
  return TILE_ACTIONS.filter((action) => action.isTileEligible(tile, row, col));
}

function getTileActionLabels(tile, row, col) {
  return getEligibleTileActions(tile, row, col)
    .map((action) => action.label.replace('Build ', '').replace(' (Gov Budget)', ''));
}

function getTileTooltipDetails(row, col) {
  const tile = state.tileState[row]?.[col];
  if (!tile) return '';
  const district = getCommunityTypeLabel(row, col);
  const actionLabels = getTileActionLabels(tile, row, col);
  const actionText = actionLabels.length ? actionLabels.join(', ') : 'No build actions';
  return ` | ${district} | Actions: ${actionText}`;
}

function simulateProjectedState(effects = {}) {
  const projected = getMeterSnapshot();

  for (const [key, delta] of Object.entries(effects)) {
    if (key in projected) projected[key] = clamp(projected[key] + delta);
  }

  projected.gdp = clamp(projected.gdp + 5);
  projected.ecology = clamp(projected.ecology - 4);
  projected.poor = clamp(drift(projected.poor, projected.poorTarget, 3));
  projected.rich = clamp(drift(projected.rich, projected.richTarget, 3));

  return projected;
}

function calculateProjectedRisk(effects = {}) {
  const projected = simulateProjectedState(effects);
  const keys = ['gdp', 'ecology', 'equity', 'poor', 'rich'];

  const warnings = [];
  keys.forEach((key) => {
    if (projected[key] <= 0) {
      warnings.push({
        type: 'collapse',
        message: `Collapse risk next turn: ${RISK_LABELS[key]} could hit zero.`,
      });
      return;
    }

    if (projected[key] <= EMERGENCY_THRESHOLD) {
      warnings.push({
        type: 'crisis',
        message: `Crisis risk next turn: ${RISK_LABELS[key]} may drop below ${EMERGENCY_THRESHOLD}.`,
      });
    }
  });

  return warnings;
}

function showPolicyCard() {
  if (state.gameOver) return;
  if (state.policyResolvedThisTurn) {
    state.turnNotice = 'Policy already resolved this turn.';
    showScreen('screen-board');
    return;
  }

  state.turnNotice = '';
  state.selectedChoiceIndex = null;
  state.projectedRisk = [];

  renderPolicyCard(state.currentCard);
  showScreen('screen-policy');
}

function renderPolicyCard(card) {
  if (!card) return;

  document.getElementById('policy-header').innerHTML = `
    <div class="policy-category">${card.icon} ${card.category}</div>
    <div class="policy-title">${card.title}</div>
  `;
  document.getElementById('policy-body').textContent = `${card.description}`;

  const theoryEl = document.getElementById('policy-theory');
  theoryEl.textContent = card.theoryNote || '';
  theoryEl.style.display = card.theoryNote && card.theoryNote.trim() ? 'block' : 'none';

  const choicesEl = document.getElementById('policy-choices');
  choicesEl.innerHTML = '<div class="choices-heading">Policy options:</div>';

  const selected = state.selectedChoiceIndex;
  const skipTargetKeys = ['poorTarget', 'richTarget'];

  card.choices.forEach((choice, index) => {
    const effectsHtml = Object.entries(choice.effects || {})
      .map(([key, delta]) => {
        if (skipTargetKeys.includes(key)) return '';
        const cls = delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral';
        const sign = delta > 0 ? '+' : '';
        const label = METERS.find((meter) => meter.key === key)?.label || key;
        return `<span class="effect-badge ${cls}">${label} ${sign}${delta}</span>`;
      })
      .filter(Boolean)
      .join('');

    const risk = calculateProjectedRisk(choice.effects || {});

    const btn = document.createElement('button');
    btn.className = `btn-choice${selected === index ? ' selected' : ''}`;
    btn.setAttribute('aria-label', choice.label);
    btn.setAttribute('aria-pressed', selected === index ? 'true' : 'false');
    btn.innerHTML = `
      <span class="choice-label">${String.fromCharCode(65 + index)}) ${choice.label}</span>
      <span class="choice-preview">${choice.preview || ''}</span>
      <div class="choice-effects">${effectsHtml}</div>
    `;

    btn.onclick = () => {
      state.selectedChoiceIndex = index;
      state.projectedRisk = risk;
      renderPolicyCard(state.currentCard);
    };

    choicesEl.appendChild(btn);
  });

  const confirmWrap = document.createElement('div');
  confirmWrap.className = 'policy-confirm-wrap';

  const confirmBtn = document.createElement('button');
  confirmBtn.className = 'btn-primary';
  confirmBtn.textContent = 'CONFIRM POLICY';
  confirmBtn.disabled = selected === null || selected === undefined;
  confirmBtn.onclick = () => {
    if (state.selectedChoiceIndex !== null && state.selectedChoiceIndex !== undefined) {
      applyPolicyChoice(state.selectedChoiceIndex);
    }
  };

  confirmWrap.appendChild(confirmBtn);
  choicesEl.appendChild(confirmWrap);
}

function applyPolicyChoice(choiceIndex) {
  const card = state.currentCard;
  if (!card || state.policyResolvedThisTurn) return;

  const choice = card.choices[choiceIndex];
  state.lastChoice = choice;
  state.prevMeters = getMeterSnapshot();

  applyEffects(choice.effects || {});

  if (choice.mapEffect) {
    applyMapEffect(choice.mapEffect);
  }

  if (typeof choice.corporatePressure === 'number') {
    state.corporatePressure = Math.max(0, state.corporatePressure + choice.corporatePressure);
  }

  recordCrisisEvents('policy');

  state.policyResolvedThisTurn = true;
  state.turnNotice = '';

  state.policyHistory.push({ turn: state.turn, card: card.id, choice: choiceIndex });
  state.turnActionsTaken.push(`Policy: ${choice.label}`);

  renderConsequenceScreen(card, choice);
  showScreen('screen-consequence');
}

function renderConsequenceScreen(card, choice) {
  document.getElementById('consequence-summary').textContent =
    `Policy recorded: "${choice.label}". ${choice.preview || ''}`;

  const metersEl = document.getElementById('consequence-meters');
  metersEl.innerHTML = METERS.map((meter) => {
    const prev = state.prevMeters[meter.key] ?? 0;
    const curr = state[meter.key];
    const delta = curr - prev;
    const cls = delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral';
    const sign = delta > 0 ? '+' : '';
    const changeStr = delta !== 0 ? `${sign}${delta}` : '—';

    return `
      <div class="consequence-meter-row">
        <span>${meter.icon} ${meter.label}</span>
        <span>${prev} → <strong>${curr}</strong></span>
        <span class="consequence-change ${cls}">${changeStr}</span>
      </div>
    `;
  }).join('');

  const quoteKey = choice.quoteKey || card.quoteKey || 'treadmill_tick';
  document.getElementById('consequence-quote').textContent = QUOTES[quoteKey] || '';

  const nextBtn = document.getElementById('consequence-next-btn');
  if (nextBtn) {
    nextBtn.textContent = 'RETURN TO TURN →';
    nextBtn.onclick = () => showScreen('screen-board');
  }
}

function getSelectedTileData() {
  if (!state.selectedTile) return null;
  const { col, row } = state.selectedTile;
  if (row < 0 || row >= MAP_ROWS || col < 0 || col >= MAP_COLS) return null;
  return state.tileState[row][col];
}

function addFactoryLocation(row, col) {
  const exists = state.factoryLocations.some((entry) => entry.row === row && entry.col === col);
  if (!exists) state.factoryLocations.push({ row, col });
}

function removeFactoryLocation(row, col) {
  state.factoryLocations = state.factoryLocations.filter((entry) => !(entry.row === row && entry.col === col));
}

function adjustPollution(row, col, delta) {
  if (row < 0 || row >= MAP_ROWS || col < 0 || col >= MAP_COLS) return;
  const tile = state.tileState[row][col];
  tile.pollution = clamp(tile.pollution + delta, 0, 1);
}

function applyTileMapAction(action, row, col) {
  const tile = state.tileState[row][col];
  if (!tile) return;

  if (action.id === 'build_factory') {
    tile.zone = 'FA';
    adjustPollution(row, col, +0.22);
    getNeighborTiles(row, col, 1).forEach(({ row: r, col: c }) => adjustPollution(r, c, +0.08));
    addFactoryLocation(row, col);
    return;
  }

  if (action.id === 'build_park') {
    tile.zone = 'PK';
    adjustPollution(row, col, -0.22);
    getNeighborTiles(row, col, 1).forEach(({ row: r, col: c }) => adjustPollution(r, c, -0.08));
    removeFactoryLocation(row, col);
    return;
  }

  if (action.id === 'build_low_house') {
    tile.zone = 'PO';
    adjustPollution(row, col, -0.06);
    removeFactoryLocation(row, col);
    return;
  }

  if (action.id === 'build_high_house') {
    tile.zone = 'RH';
    adjustPollution(row, col, -0.03);
    removeFactoryLocation(row, col);
    return;
  }

  if (action.id === 'clean_area') {
    adjustPollution(row, col, -0.45);
    getNeighborTiles(row, col, 1).forEach(({ row: r, col: c }) => adjustPollution(r, c, -0.15));
    if (tile.zone === 'PL' && tile.pollution <= 0.12) {
      tile.zone = 'EM';
    }
  }
}

function spawnFloatingDeltaForTile(col, row, text, tone) {
  const layer = document.getElementById('map-fx-layer');
  const canvas = document.getElementById('game-map');
  if (!layer || !canvas) return;

  const rect = canvas.getBoundingClientRect();
  const iso = toIso(col, row);
  const left = (iso.x / canvas.width) * rect.width;
  const top = (iso.y / canvas.height) * rect.height;

  const badge = document.createElement('div');
  badge.className = `map-floating-delta ${tone || 'neutral'}`;
  badge.textContent = text;
  badge.style.left = `${left}px`;
  badge.style.top = `${top}px`;

  layer.appendChild(badge);
  setTimeout(() => badge.remove(), 950);
}

function spawnActionFeedback(action, beforeSnapshot) {
  if (!state.selectedTile) return;
  const { col, row } = state.selectedTile;

  spawnFloatingDeltaForTile(col, row, action.label, 'neutral');

  const keys = ['gdp', 'ecology', 'equity', 'poor', 'rich'];
  let shown = 0;
  keys.forEach((key) => {
    if (shown >= 3) return;
    const delta = state[key] - beforeSnapshot[key];
    if (delta === 0) return;
    const sign = delta > 0 ? '+' : '';
    const tone = delta > 0 ? 'positive' : 'negative';
    const label = RISK_LABELS[key];
    spawnFloatingDeltaForTile(col, row, `${label} ${sign}${delta}`, tone);
    shown += 1;
  });
}

function getTileActionSpendConstraint(action) {
  if (state.actionPoints < action.cost) {
    return { ok: false, reason: 'Not enough action points.' };
  }
  return { ok: true, reason: '' };
}

function applyTileAction(actionId) {
  if (state.gameOver) return;

  const selected = state.selectedTile;
  const tile = getSelectedTileData();
  if (!selected || !tile) return;

  const action = TILE_ACTIONS.find((entry) => entry.id === actionId);
  if (!action || !action.isTileEligible(tile, selected.row, selected.col)) return;

  const spendCheck = getTileActionSpendConstraint(action);
  if (!spendCheck.ok) {
    state.turnNotice = spendCheck.reason;
    renderBoard();
    return;
  }

  state.prevMeters = getMeterSnapshot();
  const beforeSnapshot = getMeterSnapshot();

  applyEffects(action.effects || {});
  applyTileMapAction(action, selected.row, selected.col);

  recordCrisisEvents('map_action');

  state.actionPoints = Math.max(0, state.actionPoints - action.cost);
  state.turnActionsTaken.push(action.label);
  state.turnNotice = '';

  spawnActionFeedback(action, beforeSnapshot);

  const over = checkGameOver();
  if (over.over) {
    triggerGameOver(over);
    return;
  }

  renderBoard();
}

function renderPolicyPanel() {
  const panel = document.getElementById('board-policy-panel');
  if (!panel) return;

  if (state.policyResolvedThisTurn) {
    panel.innerHTML = `
      <div class="action-block">
        <div class="action-panel-sub done">Policy resolved this turn.</div>
      </div>
    `;
    return;
  }

  panel.innerHTML = `
    <div class="action-block">
      <button class="btn-choice action-choice" onclick="showPolicyCard()">
        <span class="choice-label">Policy Request (${state.currentCard?.category || ''})</span>
        <span class="choice-preview">${state.currentCard?.title || 'Open policy card'}</span>
      </button>
    </div>
  `;
}

function renderMapActionInfo() {
  const panel = document.getElementById('board-map-action-info');
  if (!panel) return;

  const selectedTile = getSelectedTileData();
  const selectedText = selectedTile && state.selectedTile
    ? `Selected tile: ${ZONES[selectedTile.zone]?.name || selectedTile.zone} (${state.selectedTile.col}, ${state.selectedTile.row})`
    : 'No tile selected.';

  const hintText = state.turnNotice || 'Select a tile on the map to see valid actions.';

  const actionLog = state.turnActionsTaken.length
    ? `Actions this turn: ${state.turnActionsTaken.join(', ')}`
    : 'No actions taken yet.';

  panel.innerHTML = `
    <div class="action-panel-sub"><strong>Remaining Action Points:</strong> ${state.actionPoints}</div>
    <div class="action-panel-sub"><strong>${hintText}</strong></div>
    <div class="action-panel-sub">${selectedText}</div>
    <div class="action-log">${actionLog}</div>
  `;
}

function renderTileActionMenu() {
  const menu = document.getElementById('tile-action-menu');
  if (!menu) return;

  const selectedTile = getSelectedTileData();
  if (!selectedTile || !state.selectedTile) {
    menu.style.display = 'none';
    menu.setAttribute('aria-hidden', 'true');
    menu.innerHTML = '';
    return;
  }

  const district = getCommunityTypeLabel(state.selectedTile.row, state.selectedTile.col);
  const pollutionPct = Math.round(selectedTile.pollution * 100);
  const eligibleActions = getEligibleTileActions(selectedTile, state.selectedTile.row, state.selectedTile.col);

  const actionButtons = eligibleActions.length
    ? eligibleActions.map((action) => {
      const spendCheck = getTileActionSpendConstraint(action);
      const disabled = !spendCheck.ok;
      const projectedRisk = calculateProjectedRisk(action.effects || {});

      return `
        <button class="btn-choice action-choice" ${disabled ? 'disabled' : ''} onclick="applyTileAction('${action.id}')">
          <span class="choice-label">${action.label} (${action.cost} Point)</span>
          <span class="choice-preview">${action.preview}</span>
          ${spendCheck.reason ? `<div class="action-reason">${spendCheck.reason}</div>` : ''}
        </button>
      `;
    }).join('')
    : '<div class="action-reason">No build or clean actions are valid on this tile.</div>';

  menu.innerHTML = `
    <div class="tile-action-menu-header">
      <span>Tile Actions</span>
      <button class="tile-action-close" onclick="clearTileSelection()">×</button>
    </div>
    <div class="action-panel-sub">${ZONES[selectedTile.zone]?.name || selectedTile.zone} (${state.selectedTile.col}, ${state.selectedTile.row})</div>
    <div class="action-panel-sub">${district} | Pollution ${pollutionPct}%</div>
    <div class="action-choice-list">${actionButtons}</div>
  `;

  const canvas = document.getElementById('game-map');
  const figure = canvas?.parentElement;
  if (canvas && figure) {
    const canvasRect = canvas.getBoundingClientRect();
    const figureRect = figure.getBoundingClientRect();
    const defaultLeft = canvasRect.left + canvasRect.width - 300;
    const defaultTop = canvasRect.top + 20;
    const clientX = state.tileMenuClientX ?? defaultLeft;
    const clientY = state.tileMenuClientY ?? defaultTop;
    const left = Math.max(figureRect.left + 8, Math.min(clientX + 10, canvasRect.right - 290));
    const top = Math.max(canvasRect.top + 8, Math.min(clientY - 10, canvasRect.bottom - 220));

    menu.style.left = `${left - figureRect.left}px`;
    menu.style.top = `${top - figureRect.top}px`;
  }

  menu.style.display = 'block';
  menu.setAttribute('aria-hidden', 'false');
}

function clearTileSelection() {
  state.selectedTile = null;
  state.tileMenuClientX = null;
  state.tileMenuClientY = null;
  renderBoard();
}

function handleMapTileSelect(col, row, clientX = null, clientY = null) {
  if (state.gameOver) return;
  state.selectedTile = { col, row };
  state.tileMenuClientX = clientX;
  state.tileMenuClientY = clientY;
  state.turnNotice = '';
  renderBoard();
}

function resolveEndTurn() {
  if (state.gameOver) return;

  if (!state.policyResolvedThisTurn) {
    state.turnNotice = 'Policy decision is required before ending the turn.';
    renderBoard();
    return;
  }

  const over = checkGameOver();
  if (over.over) {
    triggerGameOver(over);
    return;
  }

  finalizeTurnSummary();

  if (state.turn >= TURN_LIMIT) {
    showEndScreen();
    return;
  }

  state.turn += 1;
  startTurn();
}

function renderDashboard(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  el.innerHTML = METERS.map((meter) => {
    const val = state[meter.key];
    const prev = state.prevMeters?.[meter.key] ?? val;
    const delta = val - prev;
    const trend = delta > 0 ? '↑' : delta < 0 ? '↓' : '→';
    const trendCls = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
    const danger = val <= 20 ? 'danger' : '';

    return `
      <div class="meter-row">
        <div class="meter-label-row">
          <span class="meter-label">${meter.icon} ${meter.label}</span>
          <span>
            <span class="meter-value">${val}</span>
            <span class="meter-trend ${trendCls}" aria-label="${delta > 0 ? 'rising' : delta < 0 ? 'falling' : 'stable'}">${trend}</span>
          </span>
        </div>
        <div class="meter-bar ${danger}" aria-label="${meter.label}: ${val} out of 100">
          <div class="meter-fill" style="width:${Math.min(val, 100)}%; background:${meter.color}"></div>
          <span class="meter-warning-icon">⚠</span>
        </div>
      </div>
    `;
  }).join('');
}

function renderIntroMeters() {
  const el = document.getElementById('intro-meters');
  if (!el) return;

  const descriptions = {
    gdp: 'Auto-grows each turn - the treadmill in motion',
    ecology: 'Auto-declines each turn - growth requires ecological withdrawal',
    equity: 'Who bears the costs of development?',
    poor: 'Low-income community - lags behind policy',
    rich: 'High-income community - lags behind policy',
  };

  el.innerHTML = `<div class="intro-meter-list">${METERS.map((meter) => `
    <div class="intro-meter-item">
      <span class="intro-meter-dot" style="background:${meter.color}"></span>
      <span>${meter.icon} <strong>${meter.label}</strong> - <span class="intro-meter-desc">${descriptions[meter.key]}</span></span>
    </div>
  `).join('')}</div>`;
}

function triggerGameOver(over) {
  state.gameOver = true;
  state.gameOverReason = over.reason;
  recordCrisisEvents('game_over');
  showEndScreen(over.message);
}

function classifyMetricQuality(value) {
  if (value >= 80) return 'Strong';
  if (value >= 50) return 'Stable';
  return 'At Risk';
}

function computeFinalEvaluation(gameOverMessage) {
  const objectiveResults = evaluateObjectives();
  const completedObjectives = objectiveResults.filter((objective) => objective.completed).length;
  const crisisOccurred = state.crisisOccurred;
  const collapsed = Boolean(gameOverMessage);

  let tier = 'Fragile';
  if (!collapsed) {
    if (completedObjectives === objectiveResults.length && !crisisOccurred) {
      tier = 'Thriving';
    } else if (
      completedObjectives === objectiveResults.length ||
      completedObjectives === objectiveResults.length - 1
    ) {
      tier = 'Holding Steady';
    }
  }

  const metricQualities = METERS.map((meter) => ({
    key: meter.key,
    label: meter.label,
    value: state[meter.key],
    quality: classifyMetricQuality(state[meter.key]),
    low: state.metricLows[meter.key],
  }));

  state.scoreStars = completedObjectives;

  const reasons = [
    `Objectives achieved: ${completedObjectives}/${objectiveResults.length}`,
    crisisOccurred
      ? `Crisis history: ${state.crisisEvents.length} threshold breach(es) (<= ${EMERGENCY_THRESHOLD}).`
      : `Crisis history: No threshold breach (<= ${EMERGENCY_THRESHOLD}).`,
  ];

  return {
    tier,
    objectiveResults,
    completedObjectives,
    crisisOccurred,
    metricQualities,
    reasons,
  };
}

function showEndScreen(gameOverMessage = null) {
  const finalEval = computeFinalEvaluation(gameOverMessage);
  const outcomes = {
    Thriving: {
      icon: '🌿',
      title: 'THRIVING',
      message: 'You achieved every objective while keeping the nation out of emergency thresholds.',
    },
    'Holding Steady': {
      icon: '⚖️',
      title: 'HOLDING STEADY',
      message: 'You held the system together, but key tradeoffs and pressure points remained.',
    },
    Fragile: {
      icon: '💀',
      title: 'FRAGILE',
      message: gameOverMessage || 'The nation ended in a vulnerable state under heavy structural pressure.',
    },
  };

  const o = outcomes[finalEval.tier];
  document.getElementById('end-icon').textContent = o.icon;
  document.getElementById('end-title').textContent = `${o.title} OUTCOME`;
  document.getElementById('end-message').textContent = o.message;

  const stars = '★'.repeat(state.scoreStars) + '☆'.repeat(3 - state.scoreStars);
  document.getElementById('end-stars').innerHTML = `<strong>Campaign Stars:</strong> <span class="stars">${stars}</span>`;

  const objectiveReportEl = document.getElementById('end-objectives-report');
  if (objectiveReportEl) {
    objectiveReportEl.innerHTML = finalEval.objectiveResults
      .map((objective) => {
        const cls = objective.completed ? 'done' : 'missed';
        const icon = objective.completed ? '✓' : '✕';
        return `<div class="end-objective ${cls}">${icon} ${objective.label}</div>`;
      }).join('') + `
      <div class="end-objective ${finalEval.crisisOccurred ? 'missed' : 'done'}">
        ${finalEval.crisisOccurred ? '✕' : '✓'} Crisis threshold reached (<= ${EMERGENCY_THRESHOLD})
      </div>
    `;
  }

  const reasonHtml = `
    <h3>Outcome Rationale</h3>
    ${finalEval.reasons.map((reason) => `<div style="margin-bottom:6px;font-size:12px;">• ${reason}</div>`).join('')}
  `;
  const qualityHtml = `
    <h3 style="margin-top:14px;">Metric Quality</h3>
    ${finalEval.metricQualities.map((item) => `
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:12px;">
        <span>${item.label}</span>
        <strong>${item.quality} (${item.value}/100, low ${item.low})</strong>
      </div>
    `).join('')}
  `;

  document.getElementById('end-report').innerHTML = `
    <h3>Final Report Card</h3>
    ${METERS.map((meter) => {
      const value = state[meter.key];
      const color = value >= 50 ? 'var(--positive)' : value >= 25 ? 'var(--accent-amber)' : 'var(--negative)';
      return `
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:12px;">
          <span>${meter.icon} ${meter.label}</span>
          <strong style="color:${color}">${value}/100</strong>
        </div>
      `;
    }).join('')}
    ${reasonHtml}
    ${qualityHtml}
  `;

  showScreen('screen-end');
}

window.addEventListener('DOMContentLoaded', () => {
  initGame();
  initMapInteraction();
});
