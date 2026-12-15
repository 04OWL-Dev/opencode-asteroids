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
  constructor(x, y, angle, isEnemy = false) {
    this.x = x;
    this.y = y;
    this.isEnemy = isEnemy;
    const speed = isEnemy ? 340 : 520;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.ttl    = isEnemy ? 1.8 : 1.1;
    this.radius = isEnemy ? 3 : 2;
    this.dead   = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = this.isEnemy ? '#ff5252' : '#fff';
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
const SHIELD_DURATION         = 8;
const SHIELD_BLINK_THRESHOLD  = 2;
const SHIELD_RADIUS_PADDING   = 12;

const POWERUP_CONFIG = {
  speed: {
    label: 'VELOCIDAD',
    color: '#00e5ff',
    particleColor: '0,229,255',
    duration: SPEED_BOOST_DURATION,
    apply(targetShip) { targetShip.activateSpeedBoost(); },
  },
  shield: {
    label: 'ESCUDO',
    color: '#69f0ae',
    particleColor: '105,240,174',
    duration: SHIELD_DURATION,
    apply(targetShip) { targetShip.activateShield(); },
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

  drawSpeedIcon() {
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

  drawShieldIcon() {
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

    if (this.type === 'shield') {
      this.drawShieldIcon();
    } else {
      this.drawSpeedIcon();
    }

    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
const SHIP_ROT_SPEED = 3.5;   // rad/s
const SHIP_THRUST    = 260;   // px/s²
const SHIP_DRAG      = 0.987;

class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting       = false;
    this.invincible      = 3;
    this.shootCooldown   = 0;
    this.speedBoostTimer = 0;
    this.shieldTimer     = 0;
    this.shieldPulse     = 0;
    this.dead            = false;
  }

  get hasSpeedBoost() {
    return !this.dead && this.speedBoostTimer > 0;
  }

  get hasShield() {
    return !this.dead && this.shieldTimer > 0;
  }

  get shieldRadius() {
    return this.radius + SHIELD_RADIUS_PADDING;
  }

  activateSpeedBoost() {
    this.speedBoostTimer = SPEED_BOOST_DURATION;
  }

  activateShield() {
    this.shieldTimer = SHIELD_DURATION;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible      > 0) this.invincible      -= dt;
    if (this.shootCooldown   > 0) this.shootCooldown   -= dt;
    if (this.speedBoostTimer > 0) this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    if (this.shieldTimer     > 0) this.shieldTimer     = Math.max(0, this.shieldTimer - dt);
    if (this.hasShield)           this.shieldPulse     += dt * 5;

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
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const boosted = this.hasSpeedBoost;
    const boostColor = POWERUP_CONFIG.speed.color;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = boosted ? boostColor : '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    // Silueta clásica: triángulo con muesca trasera
    ctx.beginPath();
    ctx.moveTo( 20,  0);   // nariz
    ctx.lineTo(-12, -9);   // ala izquierda
    ctx.lineTo( -7,  0);   // muesca trasera
    ctx.lineTo(-12,  9);   // ala derecha
    ctx.closePath();
    ctx.stroke();

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      const flameLength = boosted ? rand(12, 22) : rand(6, 14);
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - flameLength, 0);
      ctx.lineTo(-8,  4);
      ctx.strokeStyle = boosted ? boostColor : 'rgba(255, 130, 0, 0.85)';
      ctx.stroke();
    }

    ctx.restore();

    if (this.hasShield) {
      this.drawShield();
    }
  }

  drawShield() {
    // Parpadeo cuando el escudo está por agotarse
    if (this.shieldTimer < SHIELD_BLINK_THRESHOLD && Math.floor(this.shieldTimer * 10) % 2 === 0) {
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
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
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
        score += a.points;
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
      p.config.apply(ship);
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
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth   = 1.2;
  ctx.lineJoin    = 'round';
  ctx.beginPath();
  ctx.moveTo( 9,  0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-3,  0);
  ctx.lineTo(-6,  5);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawPowerUpBar(config, remaining, offsetY) {
  const ratio = remaining / config.duration;
  const barX = 14;
  const barY = offsetY + 6;
  const barW = 120;
  const barH = 5;

  ctx.textAlign = 'left';
  ctx.fillStyle = config.color;
  ctx.font = '13px monospace';
  ctx.fillText(`${config.label} ${remaining.toFixed(1)}s`, barX, offsetY);

  ctx.strokeStyle = `rgba(${config.particleColor}, 0.4)`;
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, barY, barW, barH);
  ctx.fillRect(barX, barY, barW * ratio, barH);
}

function drawActivePowerUpsHUD() {
  let offsetY = 46;
  if (ship.hasSpeedBoost) {
    drawPowerUpBar(POWERUP_CONFIG.speed, ship.speedBoostTimer, offsetY);
    offsetY += 26;
  }
  if (ship.hasShield) {
    drawPowerUpBar(POWERUP_CONFIG.shield, ship.shieldTimer, offsetY);
  }
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  drawActivePowerUpsHUD();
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

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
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
