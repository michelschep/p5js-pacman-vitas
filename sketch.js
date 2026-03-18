// ================================================================
// VITAS PAC-MAN  –  p5.js
// Vitas IT-thema + Vitas de zanger als speciale geest
// Kleuren van vitas.nl: #1b3155 (navy), #cc2926 (rood), #e75e0d (oranje)
// ================================================================

// ── Kleuren ────────────────────────────────────────────────────
const C_NAVY   = '#1b3155';
const C_RED    = '#cc2926';
const C_ORANGE = '#e75e0d';
const C_WHITE  = '#ffffff';
const C_BLACK  = '#000000';
const C_GOLD   = '#FFD700';
const C_PINK   = '#FF69B4';
const C_CYAN   = '#00D4FF';
const C_WALL2  = '#2a4a80';   // lichter navy voor wand-rand

// ── Tile configuratie ───────────────────────────────────────────
const TILE = 24;
const COLS = 21;
const ROWS = 23;
const HUD_H  = 50;          // hoogte scorebalk
const W    = COLS * TILE; // 504
const H    = ROWS * TILE + HUD_H; // 602

// ── Maze tile-types ─────────────────────────────────────────────
const WALL  = 1;
const DOT   = 0;
const POWER = 2;
const EMPTY = 3;
const DOOR  = 4;

const TUNNEL_ROW = 11;

// ── Maze template (21 kolommen × 23 rijen) ──────────────────────
const MAZE_T = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1], // 0
  [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1], // 1
  [1,2,1,1,0,1,1,1,0,0,1,0,0,1,1,1,0,1,1,2,1], // 2
  [1,0,1,1,0,1,1,1,0,0,1,0,0,1,1,1,0,1,1,0,1], // 3
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1], // 4
  [1,0,1,1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,1,0,1], // 5
  [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1], // 6
  [1,1,1,1,0,1,1,1,3,3,1,3,3,1,1,1,0,1,1,1,1], // 7
  [1,1,1,1,0,1,3,3,3,3,3,3,3,3,3,1,0,1,1,1,1], // 8
  [1,1,1,1,0,1,3,1,1,1,4,1,1,1,3,1,0,1,1,1,1], // 9  ← geestendeur
  [1,1,1,1,0,1,3,1,3,3,3,3,3,1,3,1,0,1,1,1,1], // 10
  [3,3,3,3,3,3,3,1,3,3,3,3,3,1,3,3,3,3,3,3,3], // 11 ← tunnel
  [1,1,1,1,0,1,3,1,3,3,3,3,3,1,3,1,0,1,1,1,1], // 12
  [1,1,1,1,0,1,3,3,3,3,3,3,3,3,3,1,0,1,1,1,1], // 13
  [1,1,1,1,0,1,3,1,1,1,1,1,1,1,3,1,0,1,1,1,1], // 14
  [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1], // 15
  [1,0,1,1,0,1,1,1,0,0,1,0,0,1,1,1,0,1,1,0,1], // 16
  [1,2,0,1,0,0,0,0,0,0,3,0,0,0,0,0,0,1,0,2,1], // 17
  [1,1,0,1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,0,1,1], // 18
  [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1], // 19
  [1,0,1,1,1,1,1,1,0,0,1,0,0,1,1,1,1,1,1,0,1], // 20
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1], // 21
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1], // 22
];

// ── Game-state variabelen ───────────────────────────────────────
let gameState = 'start'; // 'start' | 'playing' | 'dying' | 'gameover' | 'win'
let score = 0;
let hiScore = 0;
let maze = [];
let totalDots = 0;
let dotsEaten = 0;
let pac;
let ghosts = [];
let frightenedTimer = 0;
let ghostEatCombo = 0;
const FRIGHTENED_TIME = 350;
let deathTimer = 0;
const DEATH_ANIM = 70;
let scorePopups = [];
let wakaPhase = false;
let audioCtx = null;
let level = 1;

// ================================================================
// p5.js SETUP
// ================================================================
function setup() {
  const cnv = createCanvas(W, H);
  cnv.parent('canvas-container');
  frameRate(60);
  textFont('monospace');
  initGame();
}

function initGame() {
  maze = MAZE_T.map(r => [...r]);
  totalDots = 0;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (maze[r][c] === DOT || maze[r][c] === POWER) totalDots++;
  dotsEaten = 0;
  frightenedTimer = 0;
  ghostEatCombo = 0;
  scorePopups = [];

  // Pac-Man startpositie: tile (10, 17)
  pac = {
    col: 10, row: 17,
    px: 10 * TILE + TILE / 2,
    py: 17 * TILE + TILE / 2 + HUD_H,
    dx: -1, dy: 0,
    ndx: -1, ndy: 0,
    mouthAngle: 0.3,
    mouthOpen: true,
    lives: 3,
    speed: 2.0
  };

  // Geesten: Blinky, Pinky, Inky, Vitas de zanger
  ghosts = [
    makeGhost(10,  8, C_RED,  'Blinky', { col: 0,  row: 0  },   0),
    makeGhost(10, 11, C_PINK, 'Pinky',  { col: 20, row: 0  }, 180),
    makeGhost( 9, 11, C_CYAN, 'Inky',   { col: 0,  row: 22 }, 360),
    makeGhost(11, 11, C_GOLD, 'Vitas',  { col: 20, row: 22 }, 540),
  ];
}

function makeGhost(col, row, color, name, scatter, releaseDelay) {
  const inHouse = (row >= 9 && row <= 13 && col >= 7 && col <= 13);
  return {
    col, row,
    px: col * TILE + TILE / 2,
    py: row * TILE + TILE / 2 + HUD_H,
    dx: 0, dy: -1,
    color, name, scatter,
    mode: inHouse ? 'house' : 'chase',
    releaseTimer: releaseDelay,
    songTimer: 0,
    lastTile: '',
  };
}

function resetPositions() {
  pac.col = 10; pac.row = 17;
  pac.px = 10 * TILE + TILE / 2;
  pac.py = 17 * TILE + TILE / 2 + HUD_H;
  pac.dx = -1; pac.dy = 0;
  pac.ndx = -1; pac.ndy = 0;

  const defs = [
    { col: 10, row:  8, mode: 'chase', delay:   0 },
    { col: 10, row: 11, mode: 'house', delay: 180 },
    { col:  9, row: 11, mode: 'house', delay: 360 },
    { col: 11, row: 11, mode: 'house', delay: 540 },
  ];
  for (let i = 0; i < ghosts.length; i++) {
    const g = ghosts[i], d = defs[i];
    g.col = d.col; g.row = d.row;
    g.px = d.col * TILE + TILE / 2;
    g.py = d.row * TILE + TILE / 2 + HUD_H;
    g.dx = 0; g.dy = -1;
    g.mode = d.mode;
    g.releaseTimer = d.delay;
  }
  frightenedTimer = 0;
  ghostEatCombo = 0;
}

// ================================================================
// MAIN DRAW LOOP
// ================================================================
function draw() {
  background(C_BLACK);

  if (gameState === 'start') { drawStartScreen(); return; }

  drawMaze();
  drawGhosts();
  drawPacman();
  drawHUD();

  // Score popups (geest gegeten)
  for (const sp of scorePopups) {
    noStroke();
    fill(C_WHITE);
    textSize(11);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    text(sp.pts, sp.x, sp.y - (60 - sp.life) * 0.5);
    sp.life--;
  }
  scorePopups = scorePopups.filter(s => s.life > 0);
  textStyle(NORMAL);

  if (gameState === 'playing') {
    updateGame();
  } else if (gameState === 'dying') {
    updateDying();
  } else if (gameState === 'gameover') {
    drawOverlay('GAME OVER', C_RED);
  } else if (gameState === 'win') {
    drawOverlay('VITAS WINT! 🎉', C_GOLD);
  }
}

// ================================================================
// UPDATE
// ================================================================
function updateGame() {
  updatePacman();
  updateGhosts();
  checkCollisions();

  if (frightenedTimer > 0) {
    frightenedTimer--;
    if (frightenedTimer === 0) {
      for (const g of ghosts)
        if (g.mode === 'frightened') g.mode = 'chase';
    }
  }

  if (dotsEaten >= totalDots) gameState = 'win';
}

// ── Pac-Man beweging ────────────────────────────────────────────
function updatePacman() {
  const spd = pac.speed;
  const col = constrain(Math.floor(pac.px / TILE), 0, COLS - 1);
  const row = constrain(Math.floor((pac.py - HUD_H) / TILE), 0, ROWS - 1);
  const tcx = col * TILE + TILE / 2;
  const tcy = row * TILE + TILE / 2 + HUD_H;

  const nearCX = Math.abs(pac.px - tcx) <= spd + 1;
  const nearCY = Math.abs(pac.py - tcy) <= spd + 1;

  // Probeer richting te wisselen bij de richtingsaanvraag
  if (pac.ndx !== pac.dx || pac.ndy !== pac.dy) {
    if (pac.ndx !== 0 && nearCY && walkable(col + pac.ndx, row, null)) {
      pac.py = tcy; pac.dx = pac.ndx; pac.dy = 0;
    } else if (pac.ndy !== 0 && nearCX && walkable(col, row + pac.ndy, null)) {
      pac.px = tcx; pac.dy = pac.ndy; pac.dx = 0;
    }
  }

  // Beweeg horizontaal
  if (pac.dx !== 0) {
    const nx = pac.px + pac.dx * spd;
    const lc = pac.dx > 0
      ? Math.floor((nx + TILE / 2 - 1) / TILE)
      : Math.floor((nx - TILE / 2 + 1) / TILE);
    if (walkable(lc, row, null)) { pac.px = nx; }
    else { pac.px = tcx; }
  }
  // Beweeg verticaal
  if (pac.dy !== 0) {
    const ny = pac.py + pac.dy * spd;
    const lr = pac.dy > 0
      ? Math.floor((ny - HUD_H + TILE / 2 - 1) / TILE)
      : Math.floor((ny - HUD_H - TILE / 2 + 1) / TILE);
    if (walkable(col, lr, null)) { pac.py = ny; }
    else { pac.py = tcy; }
  }

  // Tunnel wrap op rij 11
  if (row === TUNNEL_ROW) {
    if (pac.px < -TILE / 2)         pac.px = COLS * TILE - TILE / 2;
    if (pac.px > COLS * TILE + TILE / 2) pac.px = TILE / 2;
  }

  pac.col = constrain(Math.floor(pac.px / TILE), 0, COLS - 1);
  pac.row = constrain(Math.floor((pac.py - HUD_H) / TILE), 0, ROWS - 1);

  // Mondanimatie
  if (pac.dx !== 0 || pac.dy !== 0) {
    pac.mouthAngle += 0.1 * (pac.mouthOpen ? 1 : -1);
    if (pac.mouthAngle >= 0.5) { pac.mouthAngle = 0.5; pac.mouthOpen = false; }
    if (pac.mouthAngle <= 0.02) { pac.mouthAngle = 0.02; pac.mouthOpen = true; }
  }

  eatDot(pac.col, pac.row);
}

function walkable(col, row, ghostMode) {
  if (col < 0 || col >= COLS) return true;   // tunnel door
  if (row < 0 || row >= ROWS) return false;
  const t = maze[row][col];
  if (t === WALL) return false;
  if (t === DOOR) return ghostMode === 'eaten'; // alleen "eaten" geesten door de deur
  return true;
}

function eatDot(col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return;
  const t = maze[row][col];
  if (t === DOT) {
    maze[row][col] = EMPTY;
    score += 10; dotsEaten++;
    playWaka();
  } else if (t === POWER) {
    maze[row][col] = EMPTY;
    score += 50; dotsEaten++;
    frightenedTimer = FRIGHTENED_TIME;
    ghostEatCombo = 0;
    for (const g of ghosts)
      if (g.mode !== 'eaten' && g.mode !== 'house' && g.mode !== 'exiting')
        g.mode = 'frightened';
    playPowerUp();
  }
}

// ── Geesten beweging ────────────────────────────────────────────
function updateGhosts() {
  for (const g of ghosts) updateGhost(g);
}

function updateGhost(g) {
  // Fase 1: wacht in geestenhuis
  if (g.mode === 'house') {
    if (g.releaseTimer > 0) {
      g.releaseTimer--;
      // Zachtjes op en neer wiebelen
      const base = 11 * TILE + TILE / 2 + HUD_H;
      g.py = base + Math.sin(frameCount * 0.08 + g.col * 1.5) * 5;
      return;
    }
    g.mode = 'exiting';
    g.dx = 0; g.dy = -1;
  }

  // Fase 2: verlaat geestenhuis
  if (g.mode === 'exiting') {
    const tx = 10 * TILE + TILE / 2;
    const ty =  8 * TILE + TILE / 2 + HUD_H;
    if (Math.abs(g.px - tx) > 1.5) {
      g.px += (g.px < tx ? 1 : -1) * 1.5;
    } else {
      g.px = tx;
      g.py -= 1.5;
      if (g.py <= ty) {
        g.py = ty; g.mode = 'chase'; g.dx = -1; g.dy = 0;
      }
    }
    g.col = constrain(Math.floor(g.px / TILE), 0, COLS - 1);
    g.row = constrain(Math.floor((g.py - HUD_H) / TILE), 0, ROWS - 1);
    return;
  }

  // Fase 3: terug naar huis (eaten)
  if (g.mode === 'eaten') {
    const tx = 10 * TILE + TILE / 2;
    const ty =  9 * TILE + TILE / 2 + HUD_H;
    const spd = 3.0;
    const dist = Math.hypot(tx - g.px, ty - g.py);
    if (dist < spd) {
      g.px = tx; g.py = ty;
      g.col = 10; g.row = 9;
      g.mode = 'house';
      g.releaseTimer = 120;
    } else {
      const angle = Math.atan2(ty - g.py, tx - g.px);
      g.px += Math.cos(angle) * spd;
      g.py += Math.sin(angle) * spd;
      g.col = constrain(Math.floor(g.px / TILE), 0, COLS - 1);
      g.row = constrain(Math.floor((g.py - HUD_H) / TILE), 0, ROWS - 1);
    }
    return;
  }

  // Fase 4: normaal bewegen (chase / scatter / frightened)
  const spd = g.mode === 'frightened' ? 1.2 : 2.0;
  moveGhostOnGrid(g, spd);

  // Vitas de zanger: zingt periodiek zijn falsetto 🎤
  if (g.name === 'Vitas' && g.mode === 'chase') {
    g.songTimer = (g.songTimer || 0) + 1;
    if (g.songTimer >= 360) {
      playVitasFalsetto();
      g.songTimer = 0;
    }
  }
}

function moveGhostOnGrid(g, spd) {
  const col = constrain(Math.floor(g.px / TILE), 0, COLS - 1);
  const row = constrain(Math.floor((g.py - HUD_H) / TILE), 0, ROWS - 1);
  const tcx = col * TILE + TILE / 2;
  const tcy = row * TILE + TILE / 2 + HUD_H;

  // Bij tile-centrum: kies nieuwe richting (alleen bij NIEUWE tile om oscillatie te voorkomen)
  const tileKey = `${col},${row}`;
  if (g.lastTile !== tileKey && Math.abs(g.px - tcx) <= spd + 0.5 && Math.abs(g.py - tcy) <= spd + 0.5) {
    g.px = tcx; g.py = tcy;
    g.col = col; g.row = row;
    g.lastTile = tileKey;
    const dir = chooseGhostDir(g, col, row);
    g.dx = dir.dx; g.dy = dir.dy;
  }

  // Beweeg
  if (g.dx !== 0) {
    const nx = g.px + g.dx * spd;
    const lc = g.dx > 0
      ? Math.floor((nx + TILE / 2 - 1) / TILE)
      : Math.floor((nx - TILE / 2 + 1) / TILE);
    if (walkable(lc, row, g.mode)) { g.px = nx; }
    else { g.px = tcx; g.dx = -g.dx; g.dy = 0; g.lastTile = ''; }
  } else if (g.dy !== 0) {
    const ny = g.py + g.dy * spd;
    const lr = g.dy > 0
      ? Math.floor((ny - HUD_H + TILE / 2 - 1) / TILE)
      : Math.floor((ny - HUD_H - TILE / 2 + 1) / TILE);
    if (walkable(col, lr, g.mode)) { g.py = ny; }
    else { g.py = tcy; g.dy = -g.dy; g.dx = 0; g.lastTile = ''; }
  }

  // Tunnel wrap
  if (row === TUNNEL_ROW) {
    if (g.px < -TILE / 2)              g.px = COLS * TILE - TILE / 2;
    if (g.px > COLS * TILE + TILE / 2) g.px = TILE / 2;
  }

  g.col = constrain(Math.floor(g.px / TILE), 0, COLS - 1);
  g.row = constrain(Math.floor((g.py - HUD_H) / TILE), 0, ROWS - 1);
}

function chooseGhostDir(g, col, row) {
  const dirs = [
    { dx: 1, dy: 0 }, { dx: -1, dy: 0 },
    { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
  ].filter(d => {
    if (d.dx === -g.dx && d.dy === -g.dy) return false; // niet terugkeren
    return walkable(col + d.dx, row + d.dy, g.mode);
  });

  if (dirs.length === 0) return { dx: -g.dx, dy: -g.dy };
  if (dirs.length === 1) return dirs[0];

  if (g.mode === 'frightened') return random(dirs);

  const target = g.mode === 'chase'
    ? { col: pac.col, row: pac.row }
    : g.scatter;

  let best = dirs[0], bestD = Infinity;
  for (const d of dirs) {
    const dd = (col + d.dx - target.col) ** 2 + (row + d.dy - target.row) ** 2;
    if (dd < bestD) { bestD = dd; best = d; }
  }
  return best;
}

// ── Botsingen ───────────────────────────────────────────────────
function checkCollisions() {
  for (const g of ghosts) {
    if (g.mode === 'eaten' || g.mode === 'house' || g.mode === 'exiting') continue;
    const dist = Math.hypot(g.px - pac.px, g.py - pac.py);
    if (dist < TILE * 0.75) {
      if (g.mode === 'frightened') {
        g.mode = 'eaten';
        ghostEatCombo++;
        const pts = 200 * (1 << (ghostEatCombo - 1));
        score += pts;
        scorePopups.push({ x: g.px, y: g.py, pts, life: 60 });
        playGhostEat();
      } else if (gameState === 'playing') {
        gameState = 'dying';
        deathTimer = 0;
        playDeath();
      }
    }
  }
}

// ── Doodsanimatie ───────────────────────────────────────────────
function updateDying() {
  deathTimer++;
  if (deathTimer >= DEATH_ANIM + 30) {
    pac.lives--;
    if (pac.lives <= 0) {
      if (score > hiScore) hiScore = score;
      gameState = 'gameover';
    } else {
      resetPositions();
      gameState = 'playing';
    }
  }
}

// ================================================================
// TEKEN – DOOLHOF
// ================================================================
function drawMaze() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const t = maze[r][c];
      const x = c * TILE, y = r * TILE + HUD_H;

      if (t === WALL) {
        fill(C_NAVY); noStroke();
        rect(x, y, TILE, TILE);
        stroke(C_WALL2); strokeWeight(1); noFill();
        rect(x + 1, y + 1, TILE - 2, TILE - 2, 2);

      } else if (t === DOT) {
        noStroke(); fill(255, 230, 200);
        ellipse(x + TILE / 2, y + TILE / 2, 4, 4);

      } else if (t === POWER) {
        if (frameCount % 30 < 15) {
          noStroke();
          fill(C_RED);
          ellipse(x + TILE / 2, y + TILE / 2, 13, 13);
          fill(255, 100, 80, 70);
          ellipse(x + TILE / 2, y + TILE / 2, 18, 18);
        }

      } else if (t === DOOR) {
        fill(C_PINK); noStroke();
        rect(x + 2, y + TILE / 2 - 2, TILE - 4, 4, 2);
      }
    }
  }
}

// ================================================================
// TEKEN – PAC-MAN
// ================================================================
function drawPacman() {
  push();
  translate(pac.px, pac.py);

  if (gameState === 'dying') {
    // Doodsanimatie: mond sluit zich
    const prog = Math.min(deathTimer / DEATH_ANIM, 1);
    const ang = prog * PI;
    fill(C_ORANGE); noStroke();
    rotate(-HALF_PI);
    if (ang < PI - 0.05)
      arc(0, 0, TILE - 4, TILE - 4, ang, TWO_PI - ang);
  } else {
    rotate(Math.atan2(pac.dy, pac.dx));
    const mouth = pac.mouthAngle * PI;
    fill(C_ORANGE); noStroke();
    if (mouth > 0.05)
      arc(0, 0, TILE - 4, TILE - 4, mouth, TWO_PI - mouth);
    else
      ellipse(0, 0, TILE - 4, TILE - 4);
    fill(C_BLACK);
    ellipse(2, -5, 4, 4);
  }
  pop();
}

// ================================================================
// TEKEN – GEESTEN
// ================================================================
function drawGhosts() {
  for (const g of ghosts) {
    if (g.mode === 'eaten') {
      drawGhostEyes(g.px, g.py, g.dx, g.dy);
    } else if (g.mode === 'frightened') {
      const blink = frightenedTimer < 100 && frameCount % 20 < 10;
      drawFrightenedGhost(g.px, g.py, blink);
    } else {
      if (g.name === 'Vitas') drawVitasGhost(g.px, g.py);
      else drawRegularGhost(g.px, g.py, g.color, g.dx, g.dy);
    }
  }
}

function drawRegularGhost(x, y, col, dx, dy) {
  push(); translate(x, y - 1);
  fill(col); noStroke();
  arc(0, 0, 18, 18, PI, TWO_PI);   // bovenkant (halve cirkel)
  rect(-9, 0, 18, 10);              // romp
  for (let i = 0; i < 3; i++) {    // 3 golfjes onderaan
    arc(-9 + (i + 0.5) * 6, 10, 6, 8, 0, PI);
  }
  // Ogen
  const ea = Math.atan2(dy, dx);
  const ex = Math.cos(ea) * 2, ey = Math.sin(ea) * 2;
  fill(255);
  ellipse(-4, -2, 7, 9); ellipse(4, -2, 7, 9);
  fill(20, 20, 200);
  ellipse(-4 + ex, -2 + ey, 4, 5); ellipse(4 + ex, -2 + ey, 4, 5);
  pop();
}

function drawFrightenedGhost(x, y, blink) {
  push(); translate(x, y - 1);
  const bc = blink ? color(240, 240, 240) : color(30, 30, 200);
  fill(bc); noStroke();
  arc(0, 0, 18, 18, PI, TWO_PI);
  rect(-9, 0, 18, 10);
  for (let i = 0; i < 3; i++) arc(-9 + (i + 0.5) * 6, 10, 6, 8, 0, PI);
  // Bange expressie
  const fc = blink ? color(30, 30, 200) : color(255, 255, 255);
  stroke(fc); strokeWeight(1.5); noFill();
  // X-ogen
  line(-6, -4, -3, -1); line(-3, -4, -6, -1);
  line(3, -4, 6, -1);   line(6, -4, 3, -1);
  // Kronkelige mond
  beginShape();
  for (let i = 0; i <= 5; i++) vertex(-7 + i * 2.8, 5 + (i % 2 === 0 ? 2 : -1));
  endShape();
  pop();
}

function drawGhostEyes(x, y, dx, dy) {
  push(); translate(x, y - 1);
  const ea = Math.atan2(dy, dx);
  const ex = Math.cos(ea) * 2, ey = Math.sin(ea) * 2;
  fill(255);
  ellipse(-4, -2, 7, 9); ellipse(4, -2, 7, 9);
  fill(20, 20, 200);
  ellipse(-4 + ex, -2 + ey, 4, 5); ellipse(4 + ex, -2 + ey, 4, 5);
  pop();
}

// Vitas de zanger – speciale geest 🎤
function drawVitasGhost(x, y) {
  push(); translate(x, y - 1);

  // Goud lichaam
  fill(C_GOLD); noStroke();
  arc(0, 0, 18, 18, PI, TWO_PI);
  rect(-9, 0, 18, 10);
  for (let i = 0; i < 3; i++) arc(-9 + (i + 0.5) * 6, 10, 6, 8, 0, PI);

  // Glans op kostuum
  fill(255, 255, 255, 50); noStroke();
  arc(0, 0, 18, 18, PI, TWO_PI);

  // Dramatisch wit haar (3 puffen)
  fill(240, 240, 255); noStroke();
  ellipse(-7, -8, 10, 12);  // links
  ellipse(7, -8, 10, 12);   // rechts
  ellipse(0, -13, 8, 10);   // kroon

  // Gezicht (huidkleur)
  fill(255, 220, 180);
  ellipse(0, -2, 13, 13);

  // Grote dramatische ogen
  fill(70, 40, 20);
  ellipse(-3.5, -3, 4, 5); ellipse(3.5, -3, 4, 5);
  fill(0);
  ellipse(-3.5, -3, 2, 3); ellipse(3.5, -3, 2, 3);
  fill(255);
  ellipse(-2, -4, 1.5, 1.5); ellipse(4.5, -4, 1.5, 1.5);

  // Wimpers
  stroke(0); strokeWeight(0.8);
  line(-6, -5, -7, -7); line(-4, -5, -4, -7); line(-2, -5, -1, -7);
  line(1, -5,  0, -7); line(3, -5,  3, -7); line(5, -5,  6, -7);
  noStroke();

  // Zangmond (wijd open O)
  fill(160, 20, 20);
  ellipse(0, 2, 8, 9);
  fill(255, 140, 140);
  ellipse(0, 3, 5, 6);
  fill(150, 0, 80);
  ellipse(0, 4.5, 3.5, 3.5);

  // Sterretjes op kostuum
  fill(255, 255, 100, 200);
  drawStar(-6, 5, 1.5, 3.5, 4);
  drawStar(0, 6, 1.5, 3.5, 4);
  drawStar(6, 5, 1.5, 3.5, 4);

  // Muzieknootjes (dansen mee)
  const t = frameCount * 0.06;
  fill(C_WHITE); noStroke();
  textSize(8); textAlign(CENTER, CENTER);
  text('♪', -11 + sin(t) * 2,     -15 + cos(t * 0.7) * 2);
  text('♫',  12 + sin(t + 1.2) * 2, -13 + cos(t * 0.9) * 2);

  pop();
}

function drawStar(x, y, r1, r2, pts) {
  let a = -HALF_PI;
  const step = TWO_PI / pts / 2;
  beginShape();
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? r2 : r1;
    vertex(x + cos(a) * r, y + sin(a) * r);
    a += step;
  }
  endShape(CLOSE);
}

// ================================================================
// TEKEN – HUD
// ================================================================
function drawHUD() {
  // Donkere balk
  fill(10, 10, 10); noStroke();
  rect(0, 0, W, HUD_H);

  // VITAS logo-blok (links)
  fill(C_NAVY); noStroke();
  rect(0, 0, 76, HUD_H);
  fill(C_RED);
  rect(0, HUD_H - 5, 76, 5);
  fill(C_ORANGE);
  textSize(20); textStyle(BOLD);
  textAlign(LEFT, CENTER);
  text('VITAS', 7, HUD_H / 2 - 2);
  fill(C_WHITE);
  textSize(7); textStyle(NORMAL);
  text('IT SPECIALIST', 5, HUD_H - 12);

  // Score
  fill(C_ORANGE); textSize(10); textStyle(NORMAL); textAlign(LEFT, HUD_H);
  text('SCORE', 88, 6);
  fill(C_WHITE); textSize(15); textStyle(BOLD); textAlign(LEFT, CENTER);
  text(score, 88, HUD_H * 0.68);

  // Hi-Score
  fill(C_ORANGE); textSize(10); textStyle(NORMAL); textAlign(CENTER, HUD_H);
  text('HI-SCORE', W / 2, 6);
  fill(C_WHITE); textSize(15); textStyle(BOLD); textAlign(CENTER, CENTER);
  text(max(score, hiScore), W / 2, HUD_H * 0.68);

  // Levens (Pac-Man icoontjes)
  fill(C_ORANGE); textSize(10); textStyle(NORMAL); textAlign(RIGHT, HUD_H);
  text('LEVENS', W - 8, 6);
  for (let i = 0; i < pac.lives - 1; i++) {
    push();
    translate(W - 16 - i * 19, HUD_H * 0.68);
    fill(C_ORANGE); noStroke();
    arc(0, 0, 15, 15, 0.35, TWO_PI - 0.35);
    pop();
  }
  textStyle(NORMAL);
}

// ================================================================
// TEKEN – STARTSCHERM
// ================================================================
function drawStartScreen() {
  background(C_BLACK);

  // Vitas header
  fill(C_NAVY); noStroke();
  rect(0, 0, W, 105);
  fill(C_RED); rect(0, 100, W, 5);

  // Logo-tekst
  fill(C_ORANGE);
  textSize(52); textStyle(BOLD); textAlign(CENTER, CENTER);
  text('VITAS', W / 2, 48);
  fill(C_WHITE); textSize(11); textStyle(NORMAL);
  text('Jouw specialist in Microsoft development', W / 2, 87);

  // Game-titel (knippert)
  if (frameCount % 40 < 30) {
    fill(C_ORANGE); textSize(38); textStyle(BOLD);
    text('PAC-MAN', W / 2, 152);
  }

  // Omschrijving
  fill(C_WHITE); textSize(12); textStyle(NORMAL);
  text('Met Vitas de zanger als speciale geest!', W / 2, 192);
  fill(C_GOLD); textSize(11);
  text('🎤 Zet geluid aan voor zijn falsetto!', W / 2, 212);

  // Geesten-preview
  drawRegularGhost(W / 2 - 72, 262, C_RED,  1, 0);
  drawRegularGhost(W / 2 - 36, 262, C_PINK, 0, -1);
  drawRegularGhost(W / 2,      262, C_CYAN, -1, 0);
  drawVitasGhost(  W / 2 + 36, 262);

  fill(color(180, 180, 180)); textSize(10); textAlign(CENTER, CENTER);
  text('Blinky        Pinky        Inky', W / 2 - 54, 288);
  fill(C_GOLD); textSize(11);
  text('⭐ Vitas ⭐', W / 2 + 36, 288);

  // Bediening
  fill(color(140, 140, 140)); textSize(10);
  text('Gebruik de pijltjestoetsen of WASD', W / 2, 320);

  // Start-knop
  if (frameCount % 60 < 40) {
    fill(C_ORANGE); textSize(18); textStyle(BOLD);
    text('▶  DRUK SPATIE OM TE STARTEN', W / 2, 360);
  }

  // Footer
  fill(color(70, 70, 70)); textSize(9); textStyle(NORMAL);
  text('www.vitas.nl  •  Microsoft Development Specialists', W / 2, 400);
  textStyle(NORMAL);
}

function drawOverlay(msg, col) {
  fill(0, 0, 0, 160); noStroke();
  rect(0, 0, W, H);
  fill(col); textSize(34); textStyle(BOLD); textAlign(CENTER, CENTER);
  text(msg, W / 2, H / 2 - 35);
  fill(C_WHITE); textSize(16); textStyle(NORMAL);
  text('Score: ' + score, W / 2, H / 2 + 12);
  text('Hi-Score: ' + max(score, hiScore), W / 2, H / 2 + 38);
  if (frameCount % 60 < 40) {
    fill(C_ORANGE); textSize(13);
    text('Druk SPATIE om opnieuw te spelen', W / 2, H / 2 + 75);
  }
  textStyle(NORMAL);
}

// ================================================================
// TOETSEN
// ================================================================
function keyPressed() {
  // Start AudioContext bij eerste keypress (browser vereiste)
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  if (key === ' ' || keyCode === 32) {
    if (gameState === 'start') {
      gameState = 'playing';
      playIntro();
      return false;
    }
    if (gameState === 'gameover' || gameState === 'win') {
      if (score > hiScore) hiScore = score;
      score = 0; level = 1;
      initGame();
      gameState = 'playing';
      return false;
    }
  }

  if (gameState !== 'playing') return;
  if (keyCode === LEFT_ARROW  || key === 'a' || key === 'A') { pac.ndx = -1; pac.ndy =  0; }
  if (keyCode === RIGHT_ARROW || key === 'd' || key === 'D') { pac.ndx =  1; pac.ndy =  0; }
  if (keyCode === UP_ARROW    || key === 'w' || key === 'W') { pac.ndx =  0; pac.ndy = -1; }
  if (keyCode === DOWN_ARROW  || key === 's' || key === 'S') { pac.ndx =  0; pac.ndy =  1; }
  return false; // voorkom scrollen
}

// ================================================================
// AUDIO  (Web Audio API – geen extra library nodig)
// ================================================================
function ensureAudio() {
  if (!audioCtx) return false;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return true;
}

function playTone(freq, dur, type = 'square', vol = 0.22, startAt = null) {
  if (!ensureAudio()) return;
  const now = startAt || audioCtx.currentTime;
  const osc  = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + dur + 0.01);
}

function playWaka() {
  wakaPhase = !wakaPhase;
  playTone(wakaPhase ? 420 : 560, 0.07, 'square', 0.16);
}

function playPowerUp() {
  if (!ensureAudio()) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(200, now);
  osc.frequency.exponentialRampToValueAtTime(700, now + 0.35);
  gain.gain.setValueAtTime(0.32, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 0.38);
}

function playGhostEat() {
  playTone(880, 0.10, 'square', 0.28);
  playTone(1200, 0.10, 'square', 0.20, audioCtx.currentTime + 0.10);
}

function playDeath() {
  if (!ensureAudio()) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(480, now);
  osc.frequency.exponentialRampToValueAtTime(40, now + 1.1);
  gain.gain.setValueAtTime(0.38, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(now); osc.stop(now + 1.15);
}

// Vitas de zanger: iconische hoge falsetto sweep 🎤
function playVitasFalsetto() {
  if (!ensureAudio()) return;
  const now = audioCtx.currentTime;
  const notes = [
    [900,  0.12, 'sine', 0.28],
    [1800, 0.12, 'sine', 0.30],
    [2600, 0.18, 'sine', 0.32],
    [1500, 0.12, 'sine', 0.25],
    [2200, 0.20, 'sine', 0.30],
  ];
  let t = now;
  for (const [f, d, type, v] of notes) {
    playTone(f, d, type, v, t);
    t += d + 0.02;
  }
}

function playIntro() {
  if (!ensureAudio()) return;
  const now = audioCtx.currentTime;
  // Klassiek Pac-Man intro-melodietje (benadering)
  const melody = [
    [523, 0.10], [659, 0.10], [784, 0.10], [1047, 0.15],
    [988, 0.08], [932, 0.08], [880, 0.08],  [831, 0.08],
    [784, 0.14], [698, 0.08], [784, 0.14],
    [831, 0.10], [880, 0.10], [932, 0.10],
    [988, 0.14], [880, 0.08], [988, 0.28],
  ];
  let t = now + 0.05;
  for (const [f, d] of melody) {
    playTone(f, d * 0.88, 'square', 0.22, t);
    t += d;
  }
}
