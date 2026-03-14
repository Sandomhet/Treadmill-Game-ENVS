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

      ctx.fillStyle = finalColor;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

      if (tile.zone === 'FACT') {
        ctx.fillStyle = '#c8a84b';
        ctx.font = '14px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🏭', x + TILE_SIZE / 2, y + TILE_SIZE / 2);
      }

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
