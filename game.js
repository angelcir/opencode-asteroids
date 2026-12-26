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
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyE', 'KeyC'].includes(e.code))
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
  constructor(x, y, angle, color = '#fff') {
    this.x = x;
    this.y = y;
    this.color = color;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.dead = false;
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

// ── Estrella fugaz (asteroide especial) ───────────────────────────────────────
const SHOOTING_STAR_SPEED  = 200;   // velocidad 2x la normal
const SHOOTING_STAR_TTL    = 10.0;  // duración en segundos
const SHOOTING_STAR_POINTS = 250;   // puntos por destruirla

class ShootingStarAsteroid {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 10;
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    this.vx = Math.cos(angle) * SHOOTING_STAR_SPEED + rand(-30, 30);
    this.vy = Math.sin(angle) * SHOOTING_STAR_SPEED + rand(-30, 30);
    this.ttl = SHOOTING_STAR_TTL;
    this.trail = []; // almacenar posiciones para el rastro
    this.rot = rand(0, Math.PI * 2);
  }

  update(dt) {
    // Guardar posición anterior para el rastro
    this.trail.push({x: this.x, y: this.y});
    if (this.trail.length > 25) this.trail.shift();

    // Mover con wrap de pantalla (pero no afecta TTL)
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);

    this.rot += dt * 4;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = Math.max(0, this.ttl / SHOOTING_STAR_TTL);

    // Separar el rastro en subtrazos continuos para evitar líneas cruzadas por el wrap de pantalla
    const subTrails = [];
    let currentSubTrail = [];

    for (let i = 0; i < this.trail.length; i++) {
      const p = this.trail[i];
      if (currentSubTrail.length > 0) {
        const lastP = currentSubTrail[currentSubTrail.length - 1];
        if (Math.hypot(p.x - lastP.x, p.y - lastP.y) > 100) {
          subTrails.push(currentSubTrail);
          currentSubTrail = [];
        }
      }
      currentSubTrail.push(p);
    }
    if (currentSubTrail.length > 0) subTrails.push(currentSubTrail);

    // Dibujar la estela (resplandor neón + núcleo brillante)
    ctx.save();
    for (const st of subTrails) {
      if (st.length < 2) continue;
      for (let i = 0; i < st.length - 1; i++) {
        const p = st[i];
        const next = st[i + 1];
        const idxInTrail = this.trail.indexOf(p);
        const ratio = (idxInTrail >= 0 ? idxInTrail : i) / Math.max(1, this.trail.length - 1);
        const segmentAlpha = alpha * (0.15 + ratio * 0.85);
        const lineWidth = 1 + ratio * 6;

        // Resplandor cian exterior
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(next.x, next.y);
        ctx.strokeStyle = `rgba(0, 240, 255, ${segmentAlpha * 0.45})`;
        ctx.lineWidth = lineWidth + 5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Núcleo brillante de la estela
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(next.x, next.y);
        ctx.strokeStyle = `rgba(220, 255, 255, ${segmentAlpha * 0.9})`;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
    ctx.restore();

    // Dibujar el cuerpo de la estrella fugaz
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.shadowColor = '#00ffff';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = `rgba(0, 255, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';

    // Estrella de 4 puntas
    ctx.beginPath();
    const starRadius = this.radius * 1.2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 4) * Math.PI * 2;
      const r = i % 2 === 0 ? starRadius : starRadius * 0.4;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.stroke();

    // Núcleo blanco brillante
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
    ctx.beginPath();
    ctx.arc(0, 0, starRadius * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ── Skins de la nave ──────────────────────────────────────────────────────────
const SKINS = [
  {
    id: 'classic',
    name: 'CLÁSICA',
    color: '#ffffff',
    thrustColor: 'rgba(255, 130, 0, 0.85)',
    boostThrustColor: 'rgba(0, 255, 255, 0.9)',
    drawShape(ctx) {
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(-12, -9);
      ctx.lineTo( -7,  0);
      ctx.lineTo(-12,  9);
      ctx.closePath();
      ctx.stroke();
    },
    drawLife(ctx) {
      ctx.beginPath();
      ctx.moveTo( 9,  0);
      ctx.lineTo(-6, -5);
      ctx.lineTo(-3,  0);
      ctx.lineTo(-6,  5);
      ctx.closePath();
      ctx.stroke();
    }
  },
  {
    id: 'viper',
    name: 'VIPER',
    color: '#00f0ff',
    thrustColor: 'rgba(0, 240, 255, 0.9)',
    boostThrustColor: 'rgba(255, 255, 255, 0.95)',
    drawShape(ctx) {
      ctx.beginPath();
      ctx.moveTo( 22,  0);
      ctx.lineTo(-10, -12);
      ctx.lineTo( -2, -4);
      ctx.lineTo(-10,  0);
      ctx.lineTo( -2,  4);
      ctx.lineTo(-10, 12);
      ctx.closePath();
      ctx.stroke();
    },
    drawLife(ctx) {
      ctx.beginPath();
      ctx.moveTo(10,  0);
      ctx.lineTo(-5, -6);
      ctx.lineTo(-1,  0);
      ctx.lineTo(-5,  6);
      ctx.closePath();
      ctx.stroke();
    }
  },
  {
    id: 'phoenix',
    name: 'FÉNIX',
    color: '#ff5500',
    thrustColor: 'rgba(255, 85, 0, 0.95)',
    boostThrustColor: 'rgba(255, 255, 0, 0.95)',
    drawShape(ctx) {
      ctx.beginPath();
      ctx.moveTo( 24,  0);
      ctx.lineTo(  4, -6);
      ctx.lineTo(-14, -13);
      ctx.lineTo( -8,  0);
      ctx.lineTo(-14, 13);
      ctx.lineTo(  4,  6);
      ctx.closePath();
      ctx.stroke();
    },
    drawLife(ctx) {
      ctx.beginPath();
      ctx.moveTo(10,  0);
      ctx.lineTo( 2, -3);
      ctx.lineTo(-6, -7);
      ctx.lineTo(-3,  0);
      ctx.lineTo(-6,  7);
      ctx.lineTo( 2,  3);
      ctx.closePath();
      ctx.stroke();
    }
  },
  {
    id: 'spectre',
    name: 'SPECTRE',
    color: '#b000ff',
    thrustColor: 'rgba(176, 0, 255, 0.9)',
    boostThrustColor: 'rgba(0, 255, 255, 0.95)',
    drawShape(ctx) {
      ctx.beginPath();
      ctx.moveTo( 20,  0);
      ctx.lineTo(  8, -8);
      ctx.lineTo(-10, -8);
      ctx.lineTo(-16,  0);
      ctx.lineTo(-10,  8);
      ctx.lineTo(  8,  8);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#b000ff';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    },
    drawLife(ctx) {
      ctx.beginPath();
      ctx.moveTo( 9,  0);
      ctx.lineTo( 3, -4);
      ctx.lineTo(-5, -4);
      ctx.lineTo(-8,  0);
      ctx.lineTo(-5,  4);
      ctx.lineTo( 3,  4);
      ctx.closePath();
      ctx.stroke();
    }
  }
];

let currentSkinIndex = 0;
try {
  const saved = localStorage.getItem('asteroids_skin');
  if (saved !== null) {
    const idx = parseInt(saved, 10);
    if (!isNaN(idx) && idx >= 0 && idx < SKINS.length) {
      currentSkinIndex = idx;
    }
  }
} catch (e) {}

function cycleSkin() {
  currentSkinIndex = (currentSkinIndex + 1) % SKINS.length;
  try {
    localStorage.setItem('asteroids_skin', currentSkinIndex);
  } catch (e) {}
  if (ship) {
    explode(ship.x, ship.y, 6);
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.speedBoost    = 0;   // segundos restantes del boost de velocidad
this.shield        = 0;   // segundos restantes del escudo activo
    this.shieldAvailable = true; // solo disponible una vez por nivel
    this.tripleShot    = 0;   // segundos restantes del triple disparo
    this.dead          = false;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.shield        > 0) this.shield        -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;

    const ROT    = 3.5;                          // rad/s
    const THRUST = 260 * (this.speedBoost > 0 ? BOOST_MULT : 1);  // px/s²
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    // Activar escudo con 'E'
    if (pressed('KeyE') && this.shieldAvailable && this.shield <= 0) {
      this.shield = 3; // 3 segundos de duración
      this.shieldAvailable = false; // solo disponible una vez por nivel
    }

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;
    if (this.tripleShot > 0) {
      // Abanico de 3 balas (±10°) durante el triple disparo
      const SPREAD = 0.17;
      const SPREAD_COLOR = '#ff0';
      return [
        new Bullet(ox, oy, this.angle - SPREAD, SPREAD_COLOR),
        new Bullet(ox, oy, this.angle,          SPREAD_COLOR),
        new Bullet(ox, oy, this.angle + SPREAD, SPREAD_COLOR),
      ];
    }
    return [new Bullet(ox, oy, this.angle)];
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

=======
    // Dibujar escudo (antes de la nave)
    if (this.shield > 0) {
      const shieldRadius = this.radius + 45;
      const pulse = Math.sin(this.shield * 12) * 0.1 + 0.9;
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.strokeStyle = `rgba(0, 180, 255, ${0.4 + 0.3 * Math.sin(this.shield * 8)})`;
      ctx.lineWidth = 3 * pulse;
      ctx.shadowColor = '#00bfff';
      ctx.shadowBlur = 15 * pulse;
      ctx.beginPath();
      ctx.arc(0, 0, shieldRadius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const skin = SKINS[currentSkinIndex];

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    ctx.strokeStyle = skin.color;
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';

    skin.drawShape(ctx);

    // Llama del propulsor (más grande e intensa durante el boost)
    if (this.thrusting && Math.random() > (this.speedBoost > 0 ? 0.15 : 0.35)) {
      const len = rand(6, 14) * (this.speedBoost > 0 ? 1.6 : 1);
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - len, 0);
      ctx.lineTo(-8,  4);
      ctx.strokeStyle = this.speedBoost > 0 ? skin.boostThrustColor : skin.thrustColor;
      ctx.stroke();
    }

    // Estelas de velocidad durante el boost
    if (this.speedBoost > 0) {
      for (let i = 0; i < 2; i++) {
        const ox = rand(-8, 2), oy = rand(-9, 9);
        ctx.strokeStyle = skin.color;
        ctx.lineWidth   = 1;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox - rand(10, 22), oy);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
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
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Power-up (velocidad / triple disparo) ────────────────────────────────────
const BOOST_DURATION  = 5;       // segundos de boost por power-up
const BOOST_MULT      = 2;       // multiplicador de empuje
const TRIPLE_DURATION = 5;       // segundos de triple disparo por power-up

class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x      = x;
    this.y      = y;
    this.type   = type;   // 'speed' | 'triple'
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 45);
    this.vx     = Math.cos(angle) * speed;
    this.vy     = Math.sin(angle) * speed;
    this.radius = 12;
    this.rot    = 0;
    this.dead   = false;
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += dt;
  }

  draw() {
    const pulse = 1 + 0.08 * Math.sin(this.rot * 6);  // leve pulso
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(pulse, pulse);

    // Círculo con borde (cian: velocidad, amarillo: triple disparo)
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle   = this.type === 'triple' ? '#ff0' : '#0ff';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.fill();
    ctx.stroke();

    // Ícono ("W" velocidad, "3" triple disparo)
    ctx.fillStyle = '#000';
    ctx.font      = 'bold 14px monospace';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.type === 'triple' ? '3' : 'W', 0, 1);
    ctx.restore();
  }
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, shootingStars, particles, powerups;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let shootingStarTimer;

function spawnShootingStar() {
  let x, y;
  const side = Math.floor(Math.random() * 4);
  if (side === 0)      { x = rand(0, W); y = -15; }
  else if (side === 1) { x = W + 15; y = rand(0, H); }
  else if (side === 2) { x = rand(0, W); y = H + 15; }
  else                 { x = -15; y = rand(0, H); }
  shootingStars.push(new ShootingStarAsteroid(x, y));
}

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

function initGame() {
  ship      = new Ship();
  bullets   = [];
  asteroids = [];
  shootingStars = [];
  particles = [];
  powerups  = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  shootingStarTimer = rand(6, 10);
  spawnAsteroids(3 + level);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  shootingStars = [];
  powerups  = [];
  ship.reset();
  shootingStarTimer = rand(6, 10);
  spawnAsteroids(3 + level);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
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
  // Cambiar skin
  if (pressed('KeyC')) cycleSkin();

  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    shootingStars.forEach(s => s.update(dt));
    shootingStars = shootingStars.filter(s => !s.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    shootingStars.forEach(s => s.update(dt));
    shootingStars = shootingStars.filter(s => !s.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  // Temporizador de estrella fugaz (~8 segundos)
  shootingStarTimer -= dt;
  if (shootingStarTimer <= 0) {
    spawnShootingStar();
    shootingStarTimer = rand(6, 10);
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  shootingStars.forEach(s => s.update(dt));
  particles.forEach(p => p.update(dt));
  powerups.forEach(p => p.update(dt));

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);
  shootingStars = shootingStars.filter(s => !s.dead);
  powerups  = powerups.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += POINTS[a.size];
        explode(a.x, a.y, a.size * 5);

        // Probabilidad de spawn de power-up (15% grande, 10% mediano/pequeño)
        const spawnChance = a.size === 3 ? 0.15 : 0.10;
        if (Math.random() < spawnChance) {
          // Al spawnear, el tipo es 'speed' o 'triple' con 50/50
          const type = Math.random() < 0.5 ? 'speed' : 'triple';
          powerups.push(new PowerUp(a.x, a.y, type));
        }

        newAsteroids.push(...a.split());
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Bala vs estrella fugaz
  for (const b of bullets) {
    for (const s of shootingStars) {
      if (!s.dead && !b.dead && dist(b, s) < s.radius) {
        b.dead = true;
        s.dead = true;
        score += SHOOTING_STAR_POINTS;
        explode(s.x, s.y, 12);
      }
    }
  }

  // Nave vs power-up
  if (!ship.dead) {
    for (const p of powerups) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        if (p.type === 'triple') {
          ship.tripleShot = TRIPLE_DURATION;
        } else {
          ship.speedBoost = BOOST_DURATION;
        }
      }
    }
  }

  // Escudo vs asteroides y estrellas fugaces
  if (ship.shield > 0) {
    // El escudo debe cubrir la zona de colisión de la nave
    const shieldRadius = ship.radius + 45;
    
    for (const a of asteroids) {
      if (!a.dead && dist(ship, a) < shieldRadius) {
        a.dead = true;
        explode(a.x, a.y, 3);
      }
    }
    
    for (const s of shootingStars) {
      if (!s.dead && dist(ship, s) < shieldRadius) {
        s.dead = true;
        explode(s.x, s.y, 5);
      }
    }
  }

  // Nave vs asteroide
  if (ship.invincible <= 0) {
    for (const a of asteroids) {
      if (!a.dead && dist(ship, a) < ship.radius + a.radius * 0.82) {
        killShip();
        break;
      }
    }
    // Nave vs estrella fugaz (más peligrosa que asteroide normal)
    if (!ship.dead) {
      for (const s of shootingStars) {
        if (!s.dead && dist(ship, s) < ship.radius + s.radius * 1.2) {
          killShip();
          break;
        }
      }
    }
  }

  // Nivel completado (solo considera asteroides normales)
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  const skin = SKINS[currentSkinIndex];
  ctx.strokeStyle = skin.color;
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

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  const skin = SKINS[currentSkinIndex];
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);
  ctx.fillText(`SKIN: ${skin.name}`, W / 2, 46);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  // Indicador de boost de velocidad activo
  if (ship.speedBoost > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0ff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`⚡ VELOCIDAD  ${ship.speedBoost.toFixed(1)}s`, 14, 50);
  }

// Indicador de escudo activo
  if (ship.shield > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#06f';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`🛡️ ESCUDO  ${ship.shield.toFixed(1)}s`, 14, 66);
  }

  // Indicador de escudo disponible
  if (ship.shieldAvailable && ship.shield <= 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(6, 166, 255, 0.7)';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('🛡️ ESCUDO  DISPONIBLE', 14, 66);
  }

  // Indicador de triple disparo activo
  if (ship.tripleShot > 0) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ff0';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`×3 TRIPLE  ${ship.tripleShot.toFixed(1)}s`, 14, 72);
  }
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
  powerups.forEach(p => p.draw());
  shootingStars.forEach(s => s.draw());
  asteroids.forEach(a => a.draw());
  bullets.forEach(b => b.draw());
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO: REINICIAR   —   C: CAMBIAR SKIN`);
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
