function initGame() {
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

  const regularCards = POLICY_CARDS.filter(c => !c.isForcedNegotiation);
  state.policyDeck = shuffleArray(regularCards);

  renderIntroMeters();

  showScreen('screen-intro');
}

function startGame() {
  showScreen('screen-news');
  renderNewsScreen();
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.style.display = 'none');
  const target = document.getElementById(id);
  if (target) target.style.display = 'flex';

  if (id === 'screen-map') {
    renderMap();
    renderMapLegend();
    renderDashboard('dashboard-meters');
    document.getElementById('map-turn').textContent = state.turn;
  }
}

function renderNewsScreen() {
  applyAutoTick();
  spreadPollution();

  document.getElementById('news-turn-label').textContent = `TURN ${state.turn} OF 10`;
  const headlines = generateHeadlines();
  const picked = shuffleArray(headlines).slice(0, 3);
  document.getElementById('news-headlines').innerHTML =
    picked.map(h => `<div class="headline-item">${h}</div>`).join('');

  renderDashboard('news-meter-bars', true);

  const over = checkGameOver();
  if (over.over) {
    setTimeout(() => triggerGameOver(over), 800);
  }
}

function showPolicyCard() {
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

  state.prevMeters = {
    gdp: state.gdp,
    employment: state.employment,
    ecology: state.ecology,
    equity: state.equity,
    happiness: state.happiness,
  };

  applyEffects(choice.effects);

  if (choice.mapEffect) {
    applyMapEffect(choice.mapEffect);
  }

  if (typeof choice.corporatePressure === 'number') {
    state.corporatePressure = Math.max(0, state.corporatePressure + choice.corporatePressure);
  }

  state.policyHistory.push({ turn: state.turn, card: card.id, choice: choiceIndex });

  renderConsequenceScreen(card, choice);
  showScreen('screen-consequence');
}

function renderConsequenceScreen(card, choice) {
  document.getElementById('consequence-summary').textContent =
    `You chose: "${choice.label}". ${choice.preview}`;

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

window.addEventListener('DOMContentLoaded', initGame);
