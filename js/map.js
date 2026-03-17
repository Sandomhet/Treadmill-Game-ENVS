const TILE_W = 44;
const TILE_H = 22;
const MAP_COLS = 24;
const MAP_ROWS = 18;

const ZONE_BASE_COLORS = {
  'WI':  '#4a9c3a',
  'RV':  '#1a7a9a',
  'IN':  '#a8cc30',
  'IG':  '#c8a030',
  'FA':  '#585850',
  'PO':  '#c87830',
  'RH':  '#3858c8',
  'IND': '#888878',
  'PK':  '#3a8c28',
  'PL':  '#686050',
  'EM':  '#686858',
};

// --- Coordinate System ---

function toIso(col, row) {
  const canvas = document.getElementById('game-map');
  const ox = canvas.width / 2;
  const oy = 50;
  return {
    x: ox + (col - row) * (TILE_W / 2),
    y: oy + (col + row) * (TILE_H / 2)
  };
}

function fromIso(screenX, screenY) {
  const canvas = document.getElementById('game-map');
  const ox = canvas.width / 2;
  const oy = 50;
  const relX = screenX - ox;
  const relY = screenY - oy;
  const col = Math.round((relX / (TILE_W / 2) + relY / (TILE_H / 2)) / 2);
  const row = Math.round((relY / (TILE_H / 2) - relX / (TILE_W / 2)) / 2);
  return { col, row };
}

// --- Seeded Random ---

function seededRandom(col, row, zone) {
  let s = (col * 31 + row * 17 + zone.charCodeAt(0) * 7) & 0xffff;
  return function () {
    s = (s * 6364136 + 1013904223) & 0xffff;
    return (s & 0xffff) / 0xffff;
  };
}

// --- Color Helpers ---

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function darken(hex, amount) {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${Math.max(0, r - amount)},${Math.max(0, g - amount)},${Math.max(0, b - amount)})`;
}

function lighten(hex, amount) {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${Math.min(255, r + amount)},${Math.min(255, g + amount)},${Math.min(255, b + amount)})`;
}

function blendToPollution(hex, pollution) {
  const [br, bg, bb] = hexToRgb(hex);
  const [pr, pg, pb] = [104, 96, 80];
  const t = pollution;
  return `rgb(${Math.round(br + (pr - br) * t)},${Math.round(bg + (pg - bg) * t)},${Math.round(bb + (pb - bb) * t)})`;
}

// --- Core Drawing Primitives ---

function drawDiamond(ctx, x, y, fillColor, strokeColor) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + TILE_W / 2, y + TILE_H / 2);
  ctx.lineTo(x, y + TILE_H);
  ctx.lineTo(x - TILE_W / 2, y + TILE_H / 2);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.5;
    ctx.stroke();
  }
}

function drawBox(ctx, x, y, h, top, left, right, outline) {
  const hw = TILE_W / 2, hh = TILE_H / 2;
  ctx.lineWidth = 0.5;

  // Left face
  ctx.beginPath();
  ctx.moveTo(x - hw, y + hh);
  ctx.lineTo(x, y + TILE_H);
  ctx.lineTo(x, y + TILE_H + h);
  ctx.lineTo(x - hw, y + hh + h);
  ctx.closePath();
  ctx.fillStyle = left;
  ctx.fill();
  if (outline) { ctx.strokeStyle = outline; ctx.stroke(); }

  // Right face
  ctx.beginPath();
  ctx.moveTo(x + hw, y + hh);
  ctx.lineTo(x, y + TILE_H);
  ctx.lineTo(x, y + TILE_H + h);
  ctx.lineTo(x + hw, y + hh + h);
  ctx.closePath();
  ctx.fillStyle = right;
  ctx.fill();
  if (outline) { ctx.strokeStyle = outline; ctx.stroke(); }

  // Top face
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + hw, y + hh);
  ctx.lineTo(x, y + TILE_H);
  ctx.lineTo(x - hw, y + hh);
  ctx.closePath();
  ctx.fillStyle = top;
  ctx.fill();
  if (outline) { ctx.strokeStyle = outline; ctx.stroke(); }
}

// --- Ground Tile Drawers ---

function drawPixelTree(ctx, x, y, canopyColors, trunkColor) {
  ctx.fillStyle = trunkColor;
  ctx.fillRect(x - 1, y, 3, 8);
  ctx.fillStyle = darken(trunkColor, 15);
  ctx.fillRect(x - 1, y, 1, 8);

  const layers = [[12, 7], [10, 6], [8, 6], [5, 5]];
  layers.forEach(([w, h], i) => {
    const ly = y - 8 - i * 5;
    const c = canopyColors[Math.min(i, canopyColors.length - 1)];
    ctx.fillStyle = c;
    ctx.fillRect(x - Math.floor(w / 2), ly, w, h);
    ctx.fillStyle = darken(c, 20);
    ctx.fillRect(x - Math.floor(w / 2), ly + h - 2, w, 2);
    ctx.fillRect(x + Math.floor(w / 2) - 2, ly, 2, h);
    ctx.fillStyle = lighten(c, 18);
    ctx.fillRect(x - Math.floor(w / 2) + 1, ly + 1, Math.floor(w / 3), 2);
  });
}

function drawWilderness(ctx, x, y, rng) {
  const variants = ['#4a9c3a', '#469038', '#50a840', '#428c34'];
  const base = variants[Math.floor(rng() * variants.length)];
  drawDiamond(ctx, x, y, base, darken(base, 18));

  ctx.fillStyle = darken(base, 25);
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(x - 16 + Math.floor(rng() * 32), y + 6 + Math.floor(rng() * 8), 2, 1);
  }

  if (rng() > 0.7) {
    ctx.fillStyle = rng() > 0.5 ? '#f0e050' : '#f860a0';
    ctx.fillRect(x - 6 + Math.floor(rng() * 12), y + 7 + Math.floor(rng() * 5), 2, 2);
  }

  const numTrees = 1 + (rng() > 0.6 ? 1 : 0);
  for (let t = 0; t < numTrees; t++) {
    const tx = x - 12 + Math.floor(rng() * 24);
    const ty = y + 2 + Math.floor(rng() * 6);
    drawPixelTree(ctx, tx, ty, ['#1a5c18', '#2a7028', '#3a8838', '#4a9c48'], '#6a3a10');
  }
}

function drawRiver(ctx, x, y, col, row, rng) {
  const variants = ['#1a7a9a', '#187090', '#1c84a4'];
  const base = variants[Math.floor(rng() * variants.length)];
  drawDiamond(ctx, x, y, base, darken(base, 15));

  const off = (col * 5 + row * 3) % 18;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x - 14, y + 5 + off % 4, 12, 1);
  ctx.fillRect(x - 4, y + 9 + off % 3, 10, 1);
  ctx.fillRect(x + 4, y + 6 + (off + 2) % 5, 8, 1);

  ctx.fillStyle = darken(base, 20);
  ctx.fillRect(x - 8, y + 12, 16, 3);
}

function drawFarmGround(ctx, x, y, rng) {
  const base = rng() > 0.5 ? '#a8cc30' : '#98bc28';
  drawDiamond(ctx, x, y, base, darken(base, 20));

  const alt = Math.floor(rng() * 2);
  ctx.fillStyle = darken(base, 30);
  for (let i = 0; i < 4; i++) {
    if ((i + alt) % 2 === 0) ctx.fillRect(x - 16, y + 5 + i * 4, 32, 2);
  }
  ctx.fillStyle = lighten(base, 20);
  for (let i = 0; i < 3; i++) {
    if ((i + alt) % 2 === 0) {
      ctx.fillRect(x - 14, y + 5 + i * 4, 4, 1);
      ctx.fillRect(x - 4, y + 5 + i * 4, 4, 1);
      ctx.fillRect(x + 6, y + 5 + i * 4, 4, 1);
    }
  }
}

function drawIndigenous(ctx, x, y, rng) {
  const base = rng() > 0.5 ? '#c8a030' : '#b89028';
  drawDiamond(ctx, x, y, base, darken(base, 20));

  ctx.fillStyle = lighten(base, 30);
  [[-10, 8], [-4, 6], [4, 9], [10, 7], [0, 12], [-7, 13]].forEach(([px, py]) => {
    ctx.fillRect(x + px, y + py, 2, 2);
  });

  drawBox(ctx, x + 2, y + 6, 14, '#9a8830', '#6a5820', '#7a6828', '#4a3810');
  ctx.fillStyle = lighten('#c8a84b', 20);
  ctx.fillRect(x + 3, y + 2, 3, 1);
  ctx.fillRect(x + 3, y + 4, 3, 1);
  ctx.fillRect(x + 3, y + 0, 3, 1);
}

function drawPolluted(ctx, x, y, rng) {
  drawDiamond(ctx, x, y, '#686050', darken('#686050', 15));

  ctx.fillStyle = '#7a9820';
  ctx.fillRect(x - 10, y + 8, 8, 4);
  ctx.fillRect(x - 8, y + 6, 4, 8);
  ctx.fillStyle = '#9ab828';
  ctx.fillRect(x - 8, y + 9, 4, 2);

  ctx.fillStyle = '#3a3020';
  ctx.fillRect(x + 5, y + 5, 2, 6);
  ctx.fillRect(x + 9, y + 8, 2, 5);
  ctx.fillRect(x + 2, y + 9, 1, 5);
  ctx.fillStyle = '#4a4030';
  ctx.fillRect(x + 6, y + 4, 1, 2);
  ctx.fillRect(x + 10, y + 7, 1, 2);

  ctx.fillStyle = '#b0a888';
  ctx.fillRect(x - 6, y + 7, 4, 3);
  ctx.fillStyle = '#686050';
  ctx.fillRect(x - 5, y + 8, 1, 1);
  ctx.fillRect(x - 3, y + 8, 1, 1);
}

function drawEmpty(ctx, x, y, rng) {
  const variants = ['#686858', '#606050', '#706860'];
  const base = variants[Math.floor(rng() * variants.length)];
  drawDiamond(ctx, x, y, base, darken(base, 15));

  if (rng() > 0.5) {
    ctx.fillStyle = darken(base, 20);
    ctx.fillRect(x - 1, y + 8, 2, TILE_H - 8);
  }
  if (rng() > 0.55) {
    ctx.fillStyle = darken(base, 20);
    ctx.fillRect(x - 14, y + TILE_H / 2 - 1, 28, 2);
  }
}

// --- Building Drawers ---

function drawFactory(ctx, x, y) {
  drawBox(ctx, x, y, 38, '#606058', '#38382e', '#484840', '#202018');

  // Roof detail strip
  ctx.fillStyle = '#787870';
  ctx.beginPath();
  ctx.moveTo(x - TILE_W / 2, y + TILE_H / 2);
  ctx.lineTo(x, y + TILE_H);
  ctx.lineTo(x + TILE_W / 2, y + TILE_H / 2);
  ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#484840';
  ctx.beginPath();
  ctx.moveTo(x - TILE_W / 2 + 2, y + TILE_H / 2);
  ctx.lineTo(x, y + TILE_H - 2);
  ctx.lineTo(x + TILE_W / 2 - 2, y + TILE_H / 2);
  ctx.lineTo(x, y + 2);
  ctx.closePath(); ctx.fill();

  // Right face windows
  [[4, 4], [4, 12], [4, 20], [14, 4], [14, 12], [14, 20]].forEach(([wx, wy]) => {
    ctx.fillStyle = '#c8a84b'; ctx.fillRect(x + wx, y + wy, 5, 4);
    ctx.fillStyle = '#e8c870'; ctx.fillRect(x + wx + 1, y + wy + 1, 2, 2);
    ctx.fillStyle = '#806820'; ctx.fillRect(x + wx, y + wy + 3, 5, 1);
  });

  // Left face windows
  [[-18, 4], [-18, 12], [-18, 20], [-10, 6], [-10, 14]].forEach(([wx, wy]) => {
    ctx.fillStyle = '#906020'; ctx.fillRect(x + wx, y + wy, 4, 3);
    ctx.fillStyle = '#b07838'; ctx.fillRect(x + wx + 1, y + wy, 2, 2);
  });

  // Chimney 1
  ctx.fillStyle = '#282820'; ctx.fillRect(x - 10, y - 48, 8, 50);
  ctx.fillStyle = '#38382e'; ctx.fillRect(x - 10, y - 48, 3, 50);
  ctx.fillStyle = '#181810'; ctx.fillRect(x - 12, y - 50, 12, 5);
  ctx.fillStyle = '#303028'; ctx.fillRect(x - 12, y - 50, 5, 5);

  // Chimney 2
  ctx.fillStyle = '#282820'; ctx.fillRect(x + 2, y - 34, 6, 36);
  ctx.fillStyle = '#38382e'; ctx.fillRect(x + 2, y - 34, 2, 36);
  ctx.fillStyle = '#181810'; ctx.fillRect(x, y - 36, 10, 4);

  // Smoke column 1
  [[18, 8, 0.80], [20, 9, 0.65], [22, 10, 0.50], [24, 10, 0.35], [26, 10, 0.20]]
    .forEach(([sw, sh, a], i) => {
      ctx.fillStyle = `rgba(200,195,185,${a})`;
      ctx.fillRect(x - 8 - i, y - 52 - i * 9, sw, sh);
    });

  // Smoke column 2
  [[12, 5, 0.70], [13, 6, 0.55], [14, 6, 0.40], [14, 6, 0.25]]
    .forEach(([sw, sh, a], i) => {
      ctx.fillStyle = `rgba(190,185,175,${a})`;
      ctx.fillRect(x + 2 - i, y - 38 - i * 7, sw, sh);
    });

  // Warning stripe
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#c8a84b' : '#282820';
    ctx.fillRect(x + TILE_W / 2 - 10 + i * 4, y + TILE_H / 2 + 2, 4, TILE_H / 2 + 2);
  }

  // DANGER label
  ctx.fillStyle = '#c04030';
  ctx.fillRect(x - 18, y + 26, 14, 5);
  ctx.fillStyle = '#f06050';
  ctx.fillRect(x - 17, y + 27, 12, 3);
}

function drawPark(ctx, x, y) {
  drawBox(ctx, x, y, 5, '#3a9c28', '#226018', '#2e7820', '#1a4010');

  // Tree trunk
  ctx.fillStyle = '#6a3a10';
  ctx.fillRect(x - 2, y - 28, 5, 28);
  ctx.fillStyle = '#4a2808'; ctx.fillRect(x - 2, y - 28, 2, 28);

  // Canopy
  [['#1a5c18', 16, 12], ['#2a7028', 14, 10], ['#3a8838', 10, 8], ['#4a9c48', 6, 6]].forEach(([c, w, h], i) => {
    const ly = y - 16 - i * 9;
    ctx.fillStyle = c;
    ctx.fillRect(x - Math.floor(w / 2), ly, w, h);
    ctx.fillStyle = darken(c, 20);
    ctx.fillRect(x - Math.floor(w / 2), ly + h - 2, w, 2);
    ctx.fillRect(x + Math.floor(w / 2) - 2, ly, 2, h);
    ctx.fillStyle = lighten(c, 20);
    ctx.fillRect(x - Math.floor(w / 2) + 1, ly + 1, Math.floor(w / 3), 2);
  });

  // Park bench
  ctx.fillStyle = '#c8a84b';
  ctx.fillRect(x + 6, y - 1, 7, 2);
  ctx.fillRect(x + 7, y + 1, 2, 3);
  ctx.fillRect(x + 10, y + 1, 2, 3);

  // Flowers
  [['#f85050', x - 10, y + 2], ['#50d0f0', x - 7, y + 1], ['#f0e050', x + 14, y + 2], ['#a050f0', x - 3, y + 3]].forEach(([c, fx, fy]) => {
    ctx.fillStyle = c; ctx.fillRect(fx, fy, 2, 2);
    ctx.fillStyle = '#f8f830'; ctx.fillRect(fx, fy, 1, 1);
  });

  // Path
  ctx.fillStyle = '#c8a84b';
  ctx.fillRect(x - 2, y - 2, 4, 9);
  ctx.fillStyle = '#a88830';
  ctx.fillRect(x - 1, y - 2, 2, 9);
}

function drawPoorHouse(ctx, x, y, rng) {
  const wallColors = ['#c87030', '#b86828', '#d07838', '#a86020'];
  const roofColors = ['#7a3818', '#6a2e14', '#8a4020', '#5a2810'];
  const wc = wallColors[Math.floor(rng() * wallColors.length)];
  const rc = roofColors[Math.floor(rng() * roofColors.length)];
  const bh = 16 + Math.floor(rng() * 6);

  drawBox(ctx, x, y, bh, rc, darken(wc, 20), wc, '#3a1808');

  // Gabled roof
  ctx.fillStyle = lighten(rc, 12);
  ctx.beginPath();
  ctx.moveTo(x - TILE_W / 2 + 3, y + TILE_H / 2 - 1);
  ctx.lineTo(x, y - 6);
  ctx.lineTo(x + TILE_W / 2 - 3, y + TILE_H / 2 - 1);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = darken(rc, 18);
  ctx.beginPath();
  ctx.moveTo(x - TILE_W / 2 + 3, y + TILE_H / 2 - 1);
  ctx.lineTo(x, y - 6);
  ctx.lineTo(x, y + TILE_H / 2 - 1);
  ctx.closePath(); ctx.fill();

  // Window
  ctx.fillStyle = '#90b8d0'; ctx.fillRect(x + 3, y + 3, 6, 5);
  ctx.fillStyle = '#60889a'; ctx.fillRect(x + 5, y + 4, 2, 3);
  ctx.fillRect(x + 3, y + 5, 6, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x + 4, y + 4, 2, 2);

  // Door
  ctx.fillStyle = '#3a1808'; ctx.fillRect(x - 3, y + bh - 8, 5, 9);
  ctx.fillStyle = '#6a3018'; ctx.fillRect(x - 2, y + bh - 7, 2, 7);

  // Laundry line (50% chance)
  if (rng() > 0.5) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x + 8, y + 1, 12, 1);
    const clothColors = ['#c03030', '#3050c0', '#30a030', '#c0a020'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = clothColors[Math.floor(rng() * clothColors.length)];
      ctx.fillRect(x + 9 + i * 4, y + 1, 2, 3 + Math.floor(rng() * 2));
    }
  }

  // Cracked wall
  ctx.fillStyle = darken(wc, 35);
  ctx.fillRect(x - 16, y + 8, 1, 5);
  ctx.fillRect(x - 15, y + 10, 2, 1);
}

function drawRichHouse(ctx, x, y) {
  drawBox(ctx, x, y, 28, '#4060d0', '#182068', '#283898', '#0a1040');

  // White stucco facade
  ctx.fillStyle = '#f0ece0';
  ctx.beginPath();
  ctx.moveTo(x - TILE_W / 2 + 2, y + TILE_H / 2 - 1);
  ctx.lineTo(x, y - 10);
  ctx.lineTo(x + TILE_W / 2 - 2, y + TILE_H / 2 - 1);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d8d4c8';
  ctx.beginPath();
  ctx.moveTo(x - TILE_W / 2 + 2, y + TILE_H / 2 - 1);
  ctx.lineTo(x, y - 10);
  ctx.lineTo(x, y + TILE_H / 2 - 1);
  ctx.closePath(); ctx.fill();

  // Blue roof peak
  ctx.fillStyle = '#3050c0';
  ctx.fillRect(x - 2, y - 11, 4, 3);

  // Right face windows
  [[2, 2], [2, 14], [12, 4], [12, 14]].forEach(([wx, wy]) => {
    ctx.fillStyle = '#8ab8f0'; ctx.fillRect(x + wx, y + wy, 7, 9);
    ctx.fillStyle = '#5090d0'; ctx.fillRect(x + wx + 2, y + wy + 1, 3, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(x + wx + 1, y + wy + 1, 2, 3);
    ctx.fillStyle = '#304880'; ctx.fillRect(x + wx, y + wy + 8, 7, 1);
  });

  // Left face windows
  [[-18, 4], [-18, 16], [-10, 6]].forEach(([wx, wy]) => {
    ctx.fillStyle = '#6090c8'; ctx.fillRect(x + wx, y + wy, 5, 7);
    ctx.fillStyle = '#4070a8'; ctx.fillRect(x + wx + 1, y + wy + 1, 2, 5);
  });

  // Decorative columns
  ctx.fillStyle = '#e0dcd0';
  [1, 10, 19].forEach(cx_ => ctx.fillRect(x + cx_, y - 1, 2, 29));
  ctx.fillStyle = '#b0ac98';
  [1, 10, 19].forEach(cx_ => ctx.fillRect(x + cx_ + 1, y, 1, 29));

  // Grand door
  ctx.fillStyle = '#8a5020'; ctx.fillRect(x - 3, y + 18, 8, 12);
  ctx.fillStyle = '#c07030'; ctx.fillRect(x - 2, y + 19, 3, 10);
  ctx.fillStyle = '#f0d080'; ctx.fillRect(x + 2, y + 23, 2, 2);

  // Manicured hedge
  ctx.fillStyle = '#2a7020';
  ctx.fillRect(x - TILE_W / 2 + 3, y + TILE_H + 6, TILE_W - 6, 5);
  ctx.fillStyle = '#3a8830';
  ctx.fillRect(x - TILE_W / 2 + 3, y + TILE_H + 6, TILE_W - 6, 2);
  ctx.fillStyle = '#f0e050';
  for (let i = 0; i < 3; i++) ctx.fillRect(x - 12 + i * 10, y + TILE_H + 7, 2, 2);
}

function drawIndustrialStorage(ctx, x, y, rng) {
  drawBox(ctx, x, y, 20, '#888878', '#484838', '#585848', '#282820');

  // Cylindrical tank
  ctx.fillStyle = '#909080'; ctx.fillRect(x + 4, y + 2, 12, 18);
  ctx.fillStyle = '#a0a090'; ctx.fillRect(x + 4, y + 2, 12, 4);
  ctx.fillStyle = '#606050'; ctx.fillRect(x + 14, y + 2, 2, 18);

  // Bolts
  ctx.fillStyle = '#404030';
  [[5, 4], [5, 10], [5, 16], [14, 4], [14, 10], [14, 16]].forEach(([bx, by]) => ctx.fillRect(x + bx, y + by, 1, 1));

  // Pipes
  ctx.fillStyle = '#484838'; ctx.fillRect(x + 8, y - 4, 3, 6);
  ctx.fillStyle = '#585848'; ctx.fillRect(x + 8, y - 6, 8, 3);

  // Warning label
  ctx.fillStyle = '#c8a84b';
  ctx.fillRect(x + 6, y + 8, 6, 4);
  ctx.fillStyle = '#282820';
  ctx.fillRect(x + 7, y + 9, 1, 2);
  ctx.fillRect(x + 9, y + 9, 1, 2);
  ctx.fillRect(x + 8, y + 9, 1, 1);
}

// --- Dispatchers ---

function drawGroundTile(ctx, x, y, tile, rng, col, row) {
  const baseColor = blendToPollution(ZONE_BASE_COLORS[tile.zone] || '#4a9c3a', tile.pollution);

  switch (tile.zone) {
    case 'WI':  drawWilderness(ctx, x, y, rng); break;
    case 'RV':  drawRiver(ctx, x, y, col, row, rng); break;
    case 'IN':  drawFarmGround(ctx, x, y, rng); break;
    case 'IG':  drawIndigenous(ctx, x, y, rng); break;
    case 'PL':  drawPolluted(ctx, x, y, rng); break;
    case 'EM':  drawEmpty(ctx, x, y, rng); break;
    case 'PK': case 'FA': case 'PO': case 'RH': case 'IND':
      drawWilderness(ctx, x, y, rng); break;
    default:
      drawDiamond(ctx, x, y, baseColor, darken(baseColor, 18));
  }

  if (tile.pollution > 0.1) {
    ctx.fillStyle = `rgba(104,96,80,${tile.pollution * 0.55})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + TILE_W / 2, y + TILE_H / 2);
    ctx.lineTo(x, y + TILE_H);
    ctx.lineTo(x - TILE_W / 2, y + TILE_H / 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBuilding(ctx, x, y, zone, rng) {
  switch (zone) {
    case 'FA':  drawFactory(ctx, x, y); break;
    case 'PK':  drawPark(ctx, x, y); break;
    case 'PO':  drawPoorHouse(ctx, x, y, rng); break;
    case 'RH':  drawRichHouse(ctx, x, y); break;
    case 'IND': drawIndustrialStorage(ctx, x, y, rng); break;
  }
}

// --- Hover Highlight ---

function drawHoverHighlight(ctx, x, y) {
  ctx.strokeStyle = 'rgba(255,220,80,0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + TILE_W / 2, y + TILE_H / 2);
  ctx.lineTo(x, y + TILE_H);
  ctx.lineTo(x - TILE_W / 2, y + TILE_H / 2);
  ctx.closePath();
  ctx.stroke();
}

function drawSelectedHighlight(ctx, x, y) {
  ctx.strokeStyle = 'rgba(110,200,255,0.95)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + TILE_W / 2, y + TILE_H / 2);
  ctx.lineTo(x, y + TILE_H);
  ctx.lineTo(x - TILE_W / 2, y + TILE_H / 2);
  ctx.closePath();
  ctx.stroke();
}

// --- Main Render (Painter's Algorithm) ---

function renderMap() {
  const canvas = document.getElementById('game-map');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#1a1f0e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let diag = 0; diag < MAP_COLS + MAP_ROWS - 1; diag++) {
    for (let col = Math.max(0, diag - MAP_ROWS + 1); col <= Math.min(MAP_COLS - 1, diag); col++) {
      const row = diag - col;
      if (row < 0 || row >= MAP_ROWS) continue;

      const tile = state.tileState[row][col];
      const { x, y } = toIso(col, row);
      const rng = seededRandom(col, row, tile.zone);

      drawGroundTile(ctx, x, y, tile, rng, col, row);
      drawBuilding(ctx, x, y, tile.zone, rng);

      if (col === state.hoveredCol && row === state.hoveredRow) {
        drawHoverHighlight(ctx, x, y);
      }
      if (state.selectedTile && col === state.selectedTile.col && row === state.selectedTile.row) {
        drawSelectedHighlight(ctx, x, y);
      }
    }
  }
}

// --- Legend (from ZONES to match map) ---

const LEGEND_ORDER = ['WI', 'RV', 'IN', 'IG', 'PO', 'RH', 'IND', 'PK', 'FA', 'PL', 'EM'];

function renderMapLegend() {
  const legend = document.getElementById('map-legend');
  if (!legend) return;
  legend.innerHTML = LEGEND_ORDER
    .filter(k => ZONES[k])
    .map(k => {
      const { name, color } = ZONES[k];
      return `<span class="legend-item">
        <span class="legend-dot" style="background:${color}"></span>
        ${name}
      </span>`;
    })
    .join('');
}

// --- Map Effects ---

function applyMapEffect(effect) {
  if (!effect) return;

  if (effect.type === 'place_factory') {
    let placed = 0;
    for (let row = 0; row < MAP_ROWS && placed < effect.count; row++) {
      for (let col = 0; col < MAP_COLS && placed < effect.count; col++) {
        if (state.tileState[row][col].zone === effect.zone) {
          state.tileState[row][col].zone = 'FA';
          state.factoryLocations.push({ row, col });
          placed++;
        }
      }
    }
  }

  if (effect.type === 'place_park') {
    let placed = 0;
    for (let row = 0; row < MAP_ROWS && placed < effect.count; row++) {
      for (let col = 0; col < MAP_COLS && placed < effect.count; col++) {
        if (state.tileState[row][col].zone === 'EM' || state.tileState[row][col].zone === 'WI') {
          state.tileState[row][col].zone = 'PK';
          placed++;
        }
      }
    }
  }

  if (effect.type === 'pollute_river') {
    for (let row = 0; row < MAP_ROWS; row++) {
      for (let col = 0; col < MAP_COLS; col++) {
        if (state.tileState[row][col].zone === 'RV') {
          state.tileState[row][col].pollution = Math.min(1,
            state.tileState[row][col].pollution + effect.amount);
        }
      }
    }
  }

  if (effect.type === 'clear_wilderness') {
    let cleared = 0;
    for (let row = 0; row < MAP_ROWS && cleared < effect.count; row++) {
      for (let col = 0; col < MAP_COLS && cleared < effect.count; col++) {
        if (state.tileState[row][col].zone === 'WI') {
          state.tileState[row][col].zone = effect.newZone || 'EM';
          cleared++;
        }
      }
    }
  }
}

// --- Mouse Interaction ---

function onTileClicked(col, row, clientX, clientY) {
  if (typeof handleMapTileSelect === 'function') {
    handleMapTileSelect(col, row, clientX, clientY);
  }
}

function initMapInteraction() {
  const canvas = document.getElementById('game-map');

  const tooltip = document.getElementById('map-tooltip');

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const { col, row } = fromIso(mx, my);
    const inBounds = col >= 0 && col < MAP_COLS && row >= 0 && row < MAP_ROWS;

    if (inBounds && (col !== state.hoveredCol || row !== state.hoveredRow)) {
      state.hoveredCol = col;
      state.hoveredRow = row;
      renderMap();
    } else if (!inBounds && (state.hoveredCol >= 0 || state.hoveredRow >= 0)) {
      state.hoveredCol = -1;
      state.hoveredRow = -1;
      renderMap();
    }

    if (tooltip) {
      if (inBounds) {
        const tile = state.tileState[row][col];
        const zoneName = ZONES[tile?.zone]?.name || tile?.zone || 'Unknown';
        const pollutionStr = tile?.pollution > 0.01 ? ` (${Math.round(tile.pollution * 100)}% pollution)` : '';
        const detail = (typeof getTileTooltipDetails === 'function')
          ? getTileTooltipDetails(row, col)
          : '';
        tooltip.textContent = zoneName + pollutionStr + detail;
        tooltip.classList.add('visible');
        tooltip.style.left = (e.clientX + 14) + 'px';
        tooltip.style.top = (e.clientY + 14) + 'px';
        tooltip.setAttribute('aria-hidden', 'false');
      } else {
        tooltip.classList.remove('visible');
        tooltip.setAttribute('aria-hidden', 'true');
      }
    }
  });

  canvas.addEventListener('mouseleave', () => {
    state.hoveredCol = -1;
    state.hoveredRow = -1;
    renderMap();
    if (tooltip) {
      tooltip.classList.remove('visible');
      tooltip.setAttribute('aria-hidden', 'true');
    }
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const { col, row } = fromIso(mx, my);

    if (col >= 0 && col < MAP_COLS && row >= 0 && row < MAP_ROWS) {
      onTileClicked(col, row, e.clientX, e.clientY);
    }
  });
}
