'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle, { color = null, isEnemy = false } = {}) {
    this.x = wrap(x, W);
    this.y = wrap(y, H);
    this.isEnemy = isEnemy;
    const speed = isEnemy ? 340 : 520;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.ttl    = isEnemy ? 1.8 : 1.1;
    this.radius = isEnemy ? 3 : 2;
    this.color  = color || (isEnemy ? '#ff5252' : '#fff');
    this.dead   = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  get points()               { return POINTS[this.size]; }
  get powerUpDropChance()    { return POWERUP_DROP_CHANCE; }
  get explosionCount()       { return this.size * 5; }
  get explosionColor()       { return '255,255,255'; }
  get canSpawnShootingStar() { return true; }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Shooting Star ─────────────────────────────────────────────────────────────
const SHOOTING_STAR_RADIUS         = 14;
const SHOOTING_STAR_MIN_SPEED      = 210;
const SHOOTING_STAR_MAX_SPEED      = 270;
const SHOOTING_STAR_LIFETIME       = 6;
const SHOOTING_STAR_FADE_DURATION  = 1.5;
const SHOOTING_STAR_POINTS         = 250;
const SHOOTING_STAR_SPAWN_CHANCE   = 0.2;
const SHOOTING_STAR_POWERUP_CHANCE = 0.5;
const SHOOTING_STAR_COLOR          = '#ffd740';
const SHOOTING_STAR_PARTICLE_COLOR = '255,215,64';
const SHOOTING_STAR_TRAIL_LENGTH   = 14;
const SHOOTING_STAR_MAX_SEGMENT    = 100;

class ShootingStar extends Asteroid {
  constructor(x, y, targetX, targetY) {
    super(x, y, 1);
    this.radius = SHOOTING_STAR_RADIUS;
    this.ttl    = SHOOTING_STAR_LIFETIME;
    this.trail  = [];

    const angle = Math.atan2(targetY - y, targetX - x);
    const speed = rand(SHOOTING_STAR_MIN_SPEED, SHOOTING_STAR_MAX_SPEED);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(2.5, 4) * (Math.random() < 0.5 ? 1 : -1);

    // Estrella vectorial de 4 puntas
    const starPoints = 4;
    this.verts = [];
    for (let i = 0; i < starPoints * 2; i++) {
      const a = (i / (starPoints * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? this.radius : this.radius * 0.4;
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  get points()               { return SHOOTING_STAR_POINTS; }
  get powerUpDropChance()    { return SHOOTING_STAR_POWERUP_CHANCE; }
  get explosionCount()       { return 14; }
  get explosionColor()       { return SHOOTING_STAR_PARTICLE_COLOR; }
  get canSpawnShootingStar() { return false; }

  update(dt) {
    super.update(dt);
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > SHOOTING_STAR_TRAIL_LENGTH) {
      this.trail.shift();
    }

    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  split() {
    return [];
  }

  drawTrail(alpha) {
    if (this.trail.length < 2) return;

    ctx.lineWidth = 1.5;
    for (let i = 1; i < this.trail.length; i++) {
      const prev = this.trail[i - 1];
      const curr = this.trail[i];
      // Evita dibujar una línea cruzando la pantalla al envolver bordes
      if (dist(prev, curr) > SHOOTING_STAR_MAX_SEGMENT) continue;

      const segmentAlpha = (i / this.trail.length) * 0.65 * alpha;
      ctx.strokeStyle = `rgba(${SHOOTING_STAR_PARTICLE_COLOR},${segmentAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }
  }

  draw() {
    const alpha = Math.min(1, Math.max(0, this.ttl / SHOOTING_STAR_FADE_DURATION));
    ctx.save();
    this.drawTrail(alpha);

    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = SHOOTING_STAR_COLOR;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++) {
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Power-Ups ─────────────────────────────────────────────────────────────────
const POWERUP_DROP_CHANCE     = 0.2;
const POWERUP_LIFETIME        = 10;
const POWERUP_BLINK_THRESHOLD = 3;
const SPEED_BOOST_DURATION    = 5;
const SPEED_BOOST_MULTIPLIER  = 2;
const TRIPLE_SHOT_DURATION    = 5;
const TRIPLE_SHOT_COUNT       = 3;
const TRIPLE_SHOT_SPACING     = 14;
const SHIELD_DURATION         = 8;
const SHIELD_BLINK_THRESHOLD  = 2;
const SHIELD_RADIUS_PADDING   = 12;

function drawSpeedIcon() {
  ctx.beginPath();
  ctx.moveTo( 2, -8);
  ctx.lineTo(-5,  1);
  ctx.lineTo( 0,  1);
  ctx.lineTo(-2,  8);
  ctx.lineTo( 5, -1);
  ctx.lineTo( 0, -1);
  ctx.closePath();
  ctx.stroke();
}

function drawTripleShotIcon() {
  const offsets = [-6, 0, 6];
  ctx.fillStyle = POWERUP_CONFIG.tripleShot.color;
  for (const y of offsets) {
    ctx.beginPath();
    ctx.arc(0, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShieldIcon() {
  ctx.beginPath();
  ctx.moveTo( 0, -8);
  ctx.lineTo( 6, -5);
  ctx.lineTo( 5,  2);
  ctx.lineTo( 0,  8);
  ctx.lineTo(-5,  2);
  ctx.lineTo(-6, -5);
  ctx.closePath();
  ctx.stroke();
}

const POWERUP_CONFIG = {
  speed: {
    label: 'VELOCIDAD',
    color: '#00e5ff',
    particleColor: '0,229,255',
    duration: SPEED_BOOST_DURATION,
    drawIcon: drawSpeedIcon,
  },
  tripleShot: {
    label: 'TRIPLE SHOT',
    color: '#ff4081',
    particleColor: '255,64,129',
    duration: TRIPLE_SHOT_DURATION,
    drawIcon: drawTripleShotIcon,
  },
  shield: {
    label: 'ESCUDO',
    color: '#69f0ae',
    particleColor: '105,240,174',
    duration: SHIELD_DURATION,
    drawIcon: drawShieldIcon,
  },
};

const POWERUP_TYPES = Object.keys(POWERUP_CONFIG);

class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x      = x;
    this.y      = y;
    this.type   = type;
    this.config = POWERUP_CONFIG[type];
    this.radius = 14;
    this.ttl    = POWERUP_LIFETIME;
    this.pulse  = 0;
    this.dead   = false;
  }

  update(dt) {
    this.ttl   -= dt;
    this.pulse += dt * 4;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    if (this.ttl < POWERUP_BLINK_THRESHOLD && Math.floor(this.ttl * 8) % 2 === 0) return;

    const scale = 1 + Math.sin(this.pulse) * 0.08;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = this.config.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    this.config.drawIcon();

    ctx.restore();
  }
}

// ── Ship Skins ────────────────────────────────────────────────────────────────
const SKIN_STORAGE_KEY = 'asteroids_ship_skin';

function strokePolygon(points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.closePath();
  ctx.stroke();
}

const SHIP_SKINS = [
  {
    id: 'classic',
    name: 'CLÁSICA',
    strokeColor: '#ffffff',
    accentColor: '#ffffff',
    flameColor: 'rgba(255, 130, 0, 0.85)',
    bulletColor: '#ffffff',
    explosionColor: '255,255,255',
    flameOriginX: -8,
    drawHull() {
      strokePolygon([[20, 0], [-12, -9], [-7, 0], [-12, 9]]);
    },
  },
  {
    id: 'viper',
    name: 'VÍBORA',
    strokeColor: '#38ef7d',
    accentColor: '#a8ff78',
    flameColor: 'rgba(168, 255, 120, 0.9)',
    bulletColor: '#38ef7d',
    explosionColor: '56,239,125',
    flameOriginX: -12,
    drawHull(accentColor) {
      strokePolygon([[21, 0], [4, -4], [-11, -12], [-7, -4], [-12, 0], [-7, 4], [-11, 12], [4, 4]]);
      ctx.strokeStyle = accentColor;
      strokePolygon([[8, 0], [2, -2], [-2, 0], [2, 2]]);
    },
  },
  {
    id: 'phantom',
    name: 'FANTASMA',
    strokeColor: '#b388ff',
    accentColor: '#ea80fc',
    flameColor: 'rgba(234, 128, 252, 0.9)',
    bulletColor: '#ea80fc',
    explosionColor: '179,136,255',
    flameOriginX: -9,
    drawHull(accentColor) {
      strokePolygon([[18, 0], [0, -12], [-12, -10], [-6, -4], [-9, 0], [-6, 4], [-12, 10], [0, 12]]);
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(6, 0);
      ctx.lineTo(-4, 5);
      ctx.stroke();
    },
  },
  {
    id: 'crimson',
    name: 'CARMESÍ',
    strokeColor: '#ff5252',
    accentColor: '#ffab40',
    flameColor: 'rgba(255, 171, 64, 0.9)',
    bulletColor: '#ff8a80',
    explosionColor: '255,82,82',
    flameOriginX: -9,
    drawHull(accentColor) {
      strokePolygon([
        [19, -3], [10, -5], [-8, -11], [-12, -6], [-8, 0],
        [-12, 6], [-8, 11], [10, 5], [19, 3], [12, 0],
      ]);
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-3, -4);
      ctx.lineTo(7, 0);
      ctx.lineTo(-3, 4);
      ctx.stroke();
    },
  },
  {
    id: 'solar',
    name: 'SOLAR',
    strokeColor: '#ffd740',
    accentColor: '#fff59d',
    flameColor: 'rgba(255, 215, 64, 0.9)',
    bulletColor: '#ffd740',
    explosionColor: '255,215,64',
    flameOriginX: -10,
    drawHull(accentColor) {
      strokePolygon([[20, 0], [6, -7], [-6, -10], [-12, -4], [-9, 0], [-12, 4], [-6, 10], [6, 7]]);
      ctx.strokeStyle = accentColor;
      ctx.beginPath();
      ctx.arc(1, 0, 3.5, 0, Math.PI * 2);
      ctx.stroke();
    },
  },
  {
    id: 'purple',
    name: 'MORADA',
    strokeColor: '#a855f7',
    accentColor: '#e040fb',
    flameColor: 'rgba(224, 64, 251, 0.9)',
    bulletColor: '#c084fc',
    explosionColor: '168,85,247',
    flameOriginX: -9,
    sizeScale: 2,
    scoreMultiplier: 2,
    badge: '2X TAM · 2X PTS',
    drawHull(accentColor) {
      strokePolygon([[20, 0], [-12, -9], [-7, 0], [-12, 9]]);
      ctx.strokeStyle = accentColor;
      strokePolygon([[10, 0], [-4, -4], [-1, 0], [-4, 4]]);
    },
  },
];

let currentSkinIndex = loadSavedSkinIndex();

function loadSavedSkinIndex() {
  try {
    const savedId = localStorage.getItem(SKIN_STORAGE_KEY);
    const idx = SHIP_SKINS.findIndex(s => s.id === savedId);
    return idx >= 0 ? idx : 0;
  } catch {
    return 0;
  }
}

function selectSkin(index) {
  currentSkinIndex = ((index % SHIP_SKINS.length) + SHIP_SKINS.length) % SHIP_SKINS.length;
  try {
    localStorage.setItem(SKIN_STORAGE_KEY, SHIP_SKINS[currentSkinIndex].id);
  } catch {
    // Ignorar si el almacenamiento local no está disponible
  }
}

function getCurrentSkin() {
  return SHIP_SKINS[currentSkinIndex];
}

function getShipSizeScale(skin = getCurrentSkin()) {
  return skin.sizeScale ?? 1;
}

function getScoreMultiplier(skin = getCurrentSkin()) {
  return skin.scoreMultiplier ?? 1;
}

function renderShipGeometry(skin, { x, y, angle, scale = 1, lineWidth = 1.5, overrideColor = null }) {
  const strokeColor = overrideColor || skin.strokeColor;
  const accentColor = overrideColor || skin.accentColor;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth   = lineWidth;
  ctx.lineJoin    = 'round';
  skin.drawHull(accentColor);
  ctx.restore();
}

// ── Ship ──────────────────────────────────────────────────────────────────────
const SHIP_ROT_SPEED   = 3.5;   // rad/s
const SHIP_THRUST      = 260;   // px/s²
const SHIP_DRAG        = 0.987;
const SHIP_BASE_RADIUS = 12;
const SHIP_NOSE_OFFSET = 21;

class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.powerUpTimers = Object.fromEntries(POWERUP_TYPES.map(type => [type, 0]));
    this.shieldPulse   = 0;
    this.dead          = false;
  }

  hasPowerUp(type) {
    return !this.dead && this.powerUpTimers[type] > 0;
  }

  getPowerUpTimer(type) {
    return this.powerUpTimers[type] || 0;
  }

  activatePowerUp(type) {
    this.powerUpTimers[type] = POWERUP_CONFIG[type].duration;
  }

  get hasSpeedBoost() { return this.hasPowerUp('speed'); }
  get hasTripleShot() { return this.hasPowerUp('tripleShot'); }
  get hasShield()     { return this.hasPowerUp('shield'); }
  get radius()        { return SHIP_BASE_RADIUS * getShipSizeScale(); }
  get shieldRadius()  { return this.radius + SHIELD_RADIUS_PADDING * getShipSizeScale(); }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    for (const type of POWERUP_TYPES) {
      if (this.powerUpTimers[type] > 0) {
        this.powerUpTimers[type] = Math.max(0, this.powerUpTimers[type] - dt);
      }
    }
    if (this.hasShield) this.shieldPulse += dt * 5;

    const speedMultiplier = this.hasSpeedBoost ? SPEED_BOOST_MULTIPLIER : 1;
    const thrust = SHIP_THRUST * speedMultiplier;

    if (keys['ArrowLeft'])  this.angle -= SHIP_ROT_SPEED * dt;
    if (keys['ArrowRight']) this.angle += SHIP_ROT_SPEED * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * thrust * dt;
      this.vy += Math.sin(this.angle) * thrust * dt;
    }

    this.vx *= SHIP_DRAG;
    this.vy *= SHIP_DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;

    const noseOffset = SHIP_NOSE_OFFSET * getShipSizeScale();
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const count = this.hasTripleShot ? TRIPLE_SHOT_COUNT : 1;
    const color = this.hasTripleShot
      ? POWERUP_CONFIG.tripleShot.color
      : getCurrentSkin().bulletColor;

    const spawned = [];
    for (let i = 0; i < count; i++) {
      const offset = noseOffset + i * TRIPLE_SHOT_SPACING;
      spawned.push(new Bullet(this.x + cos * offset, this.y + sin * offset, this.angle, { color }));
    }
    return spawned;
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const skin = getCurrentSkin();
    const scale = getShipSizeScale(skin);
    const boosted = this.hasSpeedBoost;
    const tripleShot = this.hasTripleShot;
    const speedColor = POWERUP_CONFIG.speed.color;
    const tripleColor = POWERUP_CONFIG.tripleShot.color;
    const overrideColor = boosted ? speedColor : (tripleShot ? tripleColor : null);

    renderShipGeometry(skin, {
      x: this.x,
      y: this.y,
      angle: this.angle,
      scale,
      lineWidth: 1.5 / scale,
      overrideColor,
    });

    // Resalta la punta cuando ambos power-ups están activos
    if (boosted && tripleShot) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.scale(scale, scale);
      ctx.fillStyle = tripleColor;
      ctx.beginPath();
      ctx.arc(20, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      const flameLength = boosted ? rand(12, 22) : rand(6, 14);
      const originX = skin.flameOriginX;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      ctx.scale(scale, scale);
      ctx.lineWidth = 1.5 / scale;
      ctx.lineJoin  = 'round';
      ctx.beginPath();
      ctx.moveTo(originX, -4);
      ctx.lineTo(originX - flameLength, 0);
      ctx.lineTo(originX,  4);
      ctx.strokeStyle = boosted ? speedColor : skin.flameColor;
      ctx.stroke();
      ctx.restore();
    }

    if (this.hasShield) {
      this.drawShield();
    }
  }

  drawShield() {
    const shieldTimer = this.getPowerUpTimer('shield');
    // Parpadeo cuando el escudo está por agotarse
    if (shieldTimer < SHIELD_BLINK_THRESHOLD && Math.floor(shieldTimer * 10) % 2 === 0) {
      return;
    }

    const { color, particleColor } = POWERUP_CONFIG.shield;
    const radius = this.shieldRadius + Math.sin(this.shieldPulse) * 1.5;

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.fillStyle   = `rgba(${particleColor}, 0.12)`;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth   = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y, color = '255,255,255') {
    this.x     = x;
    this.y     = y;
    this.color = color;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(${this.color},${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, enemyBullets, asteroids, particles, powerUps;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let skinMenuOpen = false;
let skinPreviewAngle = -Math.PI / 2;

function spawnAsteroids(count) {
  const SAFE_DIST = 130;
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function trySpawnPowerUp(x, y, chance = POWERUP_DROP_CHANCE) {
  if (Math.random() < chance) {
    const type = POWERUP_TYPES[randInt(0, POWERUP_TYPES.length - 1)];
    powerUps.push(new PowerUp(x, y, type));
  }
}

function createShootingStarFromEdge() {
  const edge = randInt(0, 3);
  let x, y;
  if (edge === 0)      { x = rand(0, W); y = 0; }
  else if (edge === 1) { x = W;          y = rand(0, H); }
  else if (edge === 2) { x = rand(0, W); y = H; }
  else                 { x = 0;          y = rand(0, H); }

  const targetX = rand(W * 0.2, W * 0.8);
  const targetY = rand(H * 0.2, H * 0.8);
  return new ShootingStar(x, y, targetX, targetY);
}

function trySpawnShootingStar(targetList) {
  if (Math.random() < SHOOTING_STAR_SPAWN_CHANCE) {
    targetList.push(createShootingStarFromEdge());
  }
}

function initGame() {
  ship         = new Ship();
  bullets      = [];
  enemyBullets = [];
  asteroids    = [];
  particles    = [];
  powerUps     = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  spawnAsteroids(4);
}

function nextLevel() {
  level++;
  bullets      = [];
  enemyBullets = [];
  particles    = [];
  powerUps     = [];
  ship.reset();
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8, color = '255,255,255') {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y, color));
}

function deflectAsteroidWithShield(asteroid) {
  const dx = asteroid.x - ship.x;
  const dy = asteroid.y - ship.y;
  const distance = Math.hypot(dx, dy) || 1;
  const nx = dx / distance;
  const ny = dy / distance;
  const speed = Math.max(Math.hypot(asteroid.vx, asteroid.vy), 90);
  const minDistance = ship.shieldRadius + asteroid.radius * 0.85;

  asteroid.x  = wrap(ship.x + nx * minDistance, W);
  asteroid.y  = wrap(ship.y + ny * minDistance, H);
  asteroid.vx = nx * speed;
  asteroid.vy = ny * speed;

  explode(
    ship.x + nx * ship.shieldRadius,
    ship.y + ny * ship.shieldRadius,
    6,
    POWERUP_CONFIG.shield.particleColor
  );
}

function killShip() {
  explode(ship.x, ship.y, 14, getCurrentSkin().explosionColor);
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

function clearJustPressed() {
  for (const code of Object.keys(justPressed)) {
    justPressed[code] = false;
  }
}

function getSkinCardRect(index) {
  const cardW = 112;
  const cardH = 164;
  const gap = 12;
  const totalW = SHIP_SKINS.length * cardW + (SHIP_SKINS.length - 1) * gap;
  const startX = (W - totalW) / 2;
  return {
    x: startX + index * (cardW + gap),
    y: 210,
    w: cardW,
    h: cardH,
  };
}

canvas.addEventListener('click', e => {
  if (!skinMenuOpen) return;
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (W / rect.width);
  const my = (e.clientY - rect.top) * (H / rect.height);

  for (let i = 0; i < SHIP_SKINS.length; i++) {
    const card = getSkinCardRect(i);
    if (mx >= card.x && mx <= card.x + card.w && my >= card.y && my <= card.y + card.h) {
      selectSkin(i);
      return;
    }
  }
});

function handleSkinMenuInput(dt) {
  skinPreviewAngle += dt * 0.9;

  if (pressed('ArrowLeft'))  selectSkin(currentSkinIndex - 1);
  if (pressed('ArrowRight')) selectSkin(currentSkinIndex + 1);

  for (let i = 0; i < SHIP_SKINS.length; i++) {
    if (pressed(`Digit${i + 1}`)) selectSkin(i);
  }

  if (pressed('KeyS') || pressed('Escape') || pressed('Enter') || pressed('Space')) {
    skinMenuOpen = false;
    clearJustPressed();
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (skinMenuOpen) {
    handleSkinMenuInput(dt);
    return;
  }

  if (pressed('KeyS')) {
    skinMenuOpen = true;
    skinPreviewAngle = -Math.PI / 2;
    clearJustPressed();
    return;
  }

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    enemyBullets.forEach(b => b.update(dt));
    enemyBullets = enemyBullets.filter(b => !b.dead);
    asteroids.forEach(a => a.update(dt));
    asteroids = asteroids.filter(a => !a.dead);
    powerUps.forEach(p => p.update(dt));
    powerUps = powerUps.filter(p => !p.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  enemyBullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerUps.forEach(p => p.update(dt));

  bullets      = bullets.filter(b => !b.dead);
  enemyBullets = enemyBullets.filter(b => !b.dead);
  asteroids    = asteroids.filter(a => !a.dead);
  particles    = particles.filter(p => !p.dead);
  powerUps     = powerUps.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += a.points * getScoreMultiplier();
        explode(a.x, a.y, a.explosionCount, a.explosionColor);
        trySpawnPowerUp(a.x, a.y, a.powerUpDropChance);
        newAsteroids.push(...a.split());
        if (a.canSpawnShootingStar) {
          trySpawnShootingStar(newAsteroids);
        }
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Nave vs power-up
  for (const p of powerUps) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      ship.activatePowerUp(p.type);
      explode(p.x, p.y, 10, p.config.particleColor);
    }
  }
  powerUps = powerUps.filter(p => !p.dead);

  // Proyectiles enemigos vs nave / escudo
  for (const b of enemyBullets) {
    if (b.dead) continue;
    if (ship.hasShield && dist(ship, b) < ship.shieldRadius + b.radius) {
      b.dead = true;
      explode(b.x, b.y, 6, POWERUP_CONFIG.shield.particleColor);
    } else if (!ship.hasShield && ship.invincible <= 0 && dist(ship, b) < ship.radius + b.radius) {
      b.dead = true;
      killShip();
      break;
    }
  }
  enemyBullets = enemyBullets.filter(b => !b.dead);

  // Nave vs asteroide / estrella fugaz
  if (!ship.dead) {
    for (const a of asteroids) {
      if (ship.hasShield && dist(ship, a) < ship.shieldRadius + a.radius * 0.82) {
        deflectAsteroidWithShield(a);
      } else if (!ship.hasShield && ship.invincible <= 0 && dist(ship, a) < ship.radius + a.radius * 0.82) {
        killShip();
        break;
      }
    }
  }

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  renderShipGeometry(getCurrentSkin(), {
    x,
    y,
    angle: -Math.PI / 2,
    scale: 0.48,
    lineWidth: 2.2,
  });
}

function drawPowerUpsHUD() {
  const barX = 14;
  const barW = 120;
  const barH = 5;
  let slot = 0;

  for (const type of POWERUP_TYPES) {
    if (!ship.hasPowerUp(type)) continue;

    const { label, color, particleColor, duration } = POWERUP_CONFIG[type];
    const remaining = ship.getPowerUpTimer(type);
    const ratio = remaining / duration;
    const textY = 46 + slot * 26;
    const barY = textY + 6;

    ctx.textAlign = 'left';
    ctx.fillStyle = color;
    ctx.font = '13px monospace';
    ctx.fillText(`${label} ${remaining.toFixed(1)}s`, barX, textY);

    ctx.strokeStyle = `rgba(${particleColor}, 0.4)`;
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);
    ctx.fillRect(barX, barY, barW * ratio, barH);
    slot++;
  }
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  const scoreText = `SCORE  ${score}`;
  const multiplier = getScoreMultiplier();
  ctx.textAlign = 'left';
  ctx.fillText(scoreText, 14, 26);
  if (multiplier > 1) {
    ctx.fillStyle = getCurrentSkin().strokeColor;
    ctx.fillText(`x${multiplier}`, 22 + ctx.measureText(scoreText).width, 26);
    ctx.fillStyle = '#fff';
  }

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  drawPowerUpsHUD();

  ctx.textAlign = 'left';
  ctx.font = '12px monospace';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fillText(`NAVE: ${getCurrentSkin().name}   [S] SKINS`, 14, H - 14);
}

function drawSkinMenu() {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('SELECCIONAR NAVE', W / 2, 150);

  for (let i = 0; i < SHIP_SKINS.length; i++) {
    const skin = SHIP_SKINS[i];
    const isSelected = i === currentSkinIndex;
    const { x, y, w, h } = getSkinCardRect(i);
    const centerX = x + w / 2;

    ctx.fillStyle = isSelected ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.02)';
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = isSelected ? skin.strokeColor : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = isSelected ? 2 : 1;
    ctx.strokeRect(x, y, w, h);

    const sizeBoost = Math.min(getShipSizeScale(skin), 1.35);
    renderShipGeometry(skin, {
      x: centerX,
      y: y + 60,
      angle: isSelected ? skinPreviewAngle : -Math.PI / 2,
      scale: (isSelected ? 1.35 : 1.1) * sizeBoost,
      lineWidth: 1.5 / sizeBoost,
    });

    ctx.fillStyle = isSelected ? skin.strokeColor : 'rgba(255, 255, 255, 0.7)';
    ctx.font = isSelected ? 'bold 13px monospace' : '13px monospace';
    ctx.fillText(skin.name, centerX, y + 116);

    if (skin.badge) {
      ctx.fillStyle = skin.accentColor;
      ctx.font = '10px monospace';
      ctx.fillText(skin.badge, centerX, y + 133);
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.font = '11px monospace';
    ctx.fillText(`[${i + 1}]`, centerX, y + 150);
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '14px monospace';
  ctx.fillText(`← →, 1-${SHIP_SKINS.length} O CLIC PARA ELEGIR   —   ENTER / S / ESC PARA VOLVER`, W / 2, 425);
  ctx.restore();
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  powerUps.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  enemyBullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (skinMenuOpen) {
    drawSkinMenu();
  } else if (state === 'gameover') {
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
  }
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
