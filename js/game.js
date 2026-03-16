function initGame() {
  state.turn = 1;
  state.gdp = 55;
  state.ecology = 65;
  state.equity = 60;
  state.poor = 60;
  state.rich = 60;
  state.poorTarget = 60;
  state.richTarget = 60;
  state.prevMeters = {};
  state.corporatePressure = 0;
  state.gameOver = false;
  state.gameOverReason = '';
  state.policyHistory = [];
  state.currentCard = null;
  state.lastChoice = null;
  state.emergency = null;
  state.emergencyResolvedThisTurn = false;
  state.showingEmergencyCard = false;
  state.justResolvedEmergency = false;
  initTileState();

  const regularCards = POLICY_CARDS.filter(c => !c.isForcedNegotiation);
  state.policyDeck = shuffleArray(regularCards);

  renderIntroMeters();
  showScreen('screen-intro');
}

function startGame() {
  state.emergencyResolvedThisTurn = false;
  showScreen('screen-board');
  renderBoard();
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.style.display = 'none');
  const target = document.getElementById(id);
  if (target) target.style.display = 'flex';

  if (id === 'screen-board') {
    renderMap();
    renderMapLegend();
    renderDashboard('board-meters');
    const turnEl = document.getElementById('map-turn');
    if (turnEl) turnEl.textContent = state.turn;
  }
}

function renderBoard() {
  applyAutoTick();
  spreadPollution();

  document.getElementById('news-turn-label').textContent = `TURN ${state.turn} OF 10`;
  const headlines = generateHeadlines();
  const picked = shuffleArray(headlines).slice(0, 4);
  document.getElementById('news-headlines').innerHTML =
    picked.map(h => `<div class="headline-item">${h}</div>`).join('');

  renderDashboard('board-meters');
  renderMap();
  renderMapLegend();
  document.getElementById('map-turn').textContent = state.turn;

  const over = checkGameOver();
  if (over.over) {
    setTimeout(() => triggerGameOver(over), 800);
  }
}

function getEmergencyCard(metricKey) {
  const labels = {
    poor: 'Low-income community',
    rich: 'High-income community',
    ecology: 'Environmental health',
    equity: 'Social Equity',
    gdp: 'Economic Growth',
  };
  const label = labels[metricKey] || metricKey;
  const effectsMap = {
    poor: [
      { poor: +15, poorTarget: +10, gdp: -3 },
      { poor: +8, poorTarget: +5, equity: +3 },
    ],
    rich: [
      { rich: +15, richTarget: +10, gdp: -2 },
      { rich: +8, equity: +2 },
    ],
    ecology: [
      { ecology: +12, gdp: -4 },
      { ecology: +6, gdp: -2 },
    ],
    equity: [
      { equity: +12, gdp: -3 },
      { equity: +6, poorTarget: +3 },
    ],
    gdp: [
      { gdp: +10, ecology: -5, equity: -3 },
      { gdp: +5, ecology: -2 },
    ],
  };
  const effects = effectsMap[metricKey] || [{ [metricKey]: +10 }];
  return {
    id: 'emergency',
    title: 'Address the crisis',
    category: 'Emergency response',
    icon: '⚠️',
    description: `Choose an option to address the critical level of ${label}.`,
    theoryNote: 'Crises demand attention before the normal business of government can continue.',
    quoteKey: 'treadmill_tick',
    isEmergency: true,
    choices: [
      {
        label: 'Major intervention',
        preview: 'Significant boost to ' + label + '. Fiscal cost.',
        effects: effects[0],
        mapEffect: null,
      },
      {
        label: 'Limited intervention',
        preview: 'Moderate improvement. Lower cost.',
        effects: effects[1] || effects[0],
        mapEffect: null,
      },
      {
        label: 'Minimal response',
        preview: 'Small improvement. Avoid major spending.',
        effects: Object.fromEntries(Object.entries(effects[0]).map(([k, v]) => [k, Math.round(v * 0.4)])),
        mapEffect: null,
      },
    ],
  };
}

function showPolicyCard() {
  if (!state.emergencyResolvedThisTurn && getEmergency()) {
    state.emergency = getEmergency();
    document.getElementById('emergency-message').textContent = state.emergency.message;
    const addressBtn = document.getElementById('emergency-address-btn');
    const skipBtn = document.getElementById('emergency-skip-btn');
    addressBtn.onclick = () => {
      state.showingEmergencyCard = true;
      state.currentCard = getEmergencyCard(state.emergency.metricKey);
      state.selectedChoiceIndex = null;
      renderPolicyCard(state.currentCard);
      showScreen('screen-policy');
    };
    skipBtn.onclick = () => {
      const key = state.emergency.metricKey;
      state.prevMeters = { gdp: state.gdp, ecology: state.ecology, equity: state.equity, poor: state.poor, rich: state.rich };
      applyEffects({ [key]: -8 });
      state.emergency = null;
      state.emergencyResolvedThisTurn = true;
      showPolicyCard();
    };
    showScreen('screen-emergency');
    return;
  }

  let card;
  if (state.corporatePressure >= 2) {
    card = POLICY_CARDS.find(c => c.isForcedNegotiation);
  } else {
    card = state.policyDeck.pop();
    if (!card) {
      const regularCards = POLICY_CARDS.filter(c => !c.isForcedNegotiation);
      state.policyDeck = shuffleArray(regularCards);
      card = state.policyDeck.pop();
    }
  }
  state.currentCard = card;
  state.showingEmergencyCard = false;
  state.selectedChoiceIndex = null;
  renderPolicyCard(card);
  showScreen('screen-policy');
}

function renderPolicyCard(card) {
  document.getElementById('policy-header').innerHTML = `
    <div class="policy-category">${card.icon} ${card.category}</div>
    <div class="policy-title">${card.title}</div>
  `;
  document.getElementById('policy-body').textContent = card.description;
  const theoryEl = document.getElementById('policy-theory');
  theoryEl.textContent = card.theoryNote || '';
  theoryEl.style.display = (card.theoryNote && card.theoryNote.trim()) ? 'block' : 'none';

  const choicesEl = document.getElementById('policy-choices');
  choicesEl.innerHTML = '<div class="choices-heading">Your Options:</div>';
  const skipTargetKeys = ['poorTarget', 'richTarget'];
  const selected = state.selectedChoiceIndex;

  card.choices.forEach((choice, i) => {
    const effectsHtml = Object.entries(choice.effects || {}).map(([key, delta]) => {
      if (skipTargetKeys.includes(key)) return '';
      const cls = delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'neutral';
      const sign = delta > 0 ? '+' : '';
      const label = METERS.find(m => m.key === key)?.label || key;
      return `<span class="effect-badge ${cls}">${label} ${sign}${delta}</span>`;
    }).filter(Boolean).join('');

    const btn = document.createElement('button');
    btn.className = 'btn-choice' + (selected === i ? ' selected' : '');
    btn.setAttribute('aria-label', choice.label);
    btn.setAttribute('aria-pressed', selected === i ? 'true' : 'false');
    btn.innerHTML = `
      <span class="choice-label">${String.fromCharCode(65 + i)}) ${choice.label}</span>
      <span class="choice-preview">${choice.preview || ''}</span>
      <div class="choice-effects">${effectsHtml}</div>
    `;
    btn.onclick = () => {
      state.selectedChoiceIndex = i;
      renderPolicyCard(state.currentCard);
    };
    choicesEl.appendChild(btn);
  });

  const confirmWrap = document.createElement('div');
  confirmWrap.className = 'policy-confirm-wrap';
  const confirmBtn = document.createElement('button');
  confirmBtn.className = 'btn-primary';
  confirmBtn.textContent = 'CONFIRM CHOICE';
  confirmBtn.disabled = selected === null || selected === undefined;
  confirmBtn.onclick = () => {
    if (state.selectedChoiceIndex !== null && state.selectedChoiceIndex !== undefined) {
      applyChoice(state.selectedChoiceIndex);
    }
  };
  confirmWrap.appendChild(confirmBtn);
  choicesEl.appendChild(confirmWrap);
}

function applyChoice(choiceIndex) {
  const card = state.currentCard;
  const choice = card.choices[choiceIndex];
  state.lastChoice = choice;

  state.prevMeters = {
    gdp: state.gdp,
    ecology: state.ecology,
    equity: state.equity,
    poor: state.poor,
    rich: state.rich,
  };

  applyEffects(choice.effects || {});

  if (choice.mapEffect) {
    applyMapEffect(choice.mapEffect);
  }

  if (typeof choice.corporatePressure === 'number') {
    state.corporatePressure = Math.max(0, state.corporatePressure + choice.corporatePressure);
  }

  state.policyHistory.push({ turn: state.turn, card: card.id, choice: choiceIndex });

  if (state.showingEmergencyCard) {
    state.emergency = null;
    state.emergencyResolvedThisTurn = true;
    state.justResolvedEmergency = true;
  }

  renderConsequenceScreen(card, choice);
  showScreen('screen-consequence');
}

function renderConsequenceScreen(card, choice) {
  document.getElementById('consequence-summary').textContent =
    `You chose: "${choice.label}". ${choice.preview || ''}`;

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

  const quoteKey = choice.quoteKey || card.quoteKey || 'treadmill_tick';
  document.getElementById('consequence-quote').textContent = QUOTES[quoteKey] || '';

  const nextBtn = document.getElementById('consequence-next-btn');
  if (nextBtn) {
    nextBtn.textContent = state.justResolvedEmergency ? 'CONTINUE TO POLICY →' : 'NEXT TURN →';
    nextBtn.onclick = state.justResolvedEmergency ? () => {
      state.justResolvedEmergency = false;
      showPolicyCard();
    } : nextTurn;
  }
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
  state.emergencyResolvedThisTurn = false;
  renderBoard();
  showScreen('screen-board');
}

function renderDashboard(containerId) {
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

function renderIntroMeters() {
  const el = document.getElementById('intro-meters');
  if (!el) return;
  const descriptions = {
    gdp:                   'Auto-grows each turn — the treadmill in motion',
    ecology:               'Auto-declines each turn — growth requires ecological withdrawal',
    equity:                'Who bears the costs of development?',
    poor: 'Low-income community — lags behind policy',
    rich:  'High-income community — lags behind policy',
  };
  el.innerHTML = `<div class="intro-meter-list">` +
    METERS.map(m => `
      <div class="intro-meter-item">
        <span class="intro-meter-dot" style="background:${m.color}"></span>
        <span>${m.icon} <strong>${m.label}</strong> — <span class="intro-meter-desc">${descriptions[m.key]}</span></span>
      </div>
    `).join('') + `</div>`;
}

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
      title: 'SUSTAINABLE TREADMILL',
      message: 'You proved that growth and justice can coexist — but only through constant, active resistance to the treadmill\'s logic. This is not the norm. It is the exception.',
    },
    tension: {
      icon: '⚖️',
      title: 'A NATION IN TENSION',
      message: 'Treadmill survives, but unevenly. Some communities bore the burden so others could prosper. The treadmill slowed — it did not stop.',
    },
    collapse: {
      icon: '💀',
      title: 'THE TREADMILL WINS',
      message: gameOverMessage || 'The logic of endless growth consumed Treadmill. This is not a metaphor — it is the theory made real. (Schnaiberg 1980)',
    },
  };

  const o = outcomes[outcome];
  document.getElementById('end-icon').textContent = o.icon;
  document.getElementById('end-title').textContent = o.title;
  document.getElementById('end-message').textContent = o.message;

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

window.addEventListener('DOMContentLoaded', () => {
  initGame();
  initMapInteraction();
});
