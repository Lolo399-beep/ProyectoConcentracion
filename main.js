const canvas = document.getElementById('bokehCanvas');
const ctx = canvas.getContext('2d');
const brightnessSlider = document.getElementById('brightnessSlider');
const brightnessOverlay = document.getElementById('brightnessOverlay');
const bgMenuBtn = document.getElementById('bgMenuBtn');
const bgDropdown = document.getElementById('bgDropdown');
const bgOptions = document.querySelectorAll('.bg-option');

let currentBgMode = 'bokeh';
let time = 0;

// --- CONTROL DE BRILLO ---
function updateBrightness(val) {
  const value = parseFloat(val);
  canvas.style.filter = `brightness(${value})`;

  if (!brightnessOverlay) return;
  if (value < 1) {
    const darkness = (1 - value) * 0.9;
    brightnessOverlay.style.backgroundColor = `rgba(0, 0, 0, ${darkness})`;
    brightnessOverlay.style.mixBlendMode = 'normal';
  } else {
    const lightness = (value - 1) * 0.45;
    brightnessOverlay.style.backgroundColor = `rgba(255, 235, 200, ${lightness})`;
    brightnessOverlay.style.mixBlendMode = 'screen';
  }
}

brightnessSlider.addEventListener('input', (e) => updateBrightness(e.target.value));
updateBrightness(brightnessSlider.value);

// --- MENÚ SELECTOR DE FONDOS ---
bgMenuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  bgDropdown.classList.toggle('open');
  bgMenuBtn.classList.toggle('active');
});

document.addEventListener('click', (e) => {
  if (!bgDropdown.contains(e.target) && !bgMenuBtn.contains(e.target)) {
    bgDropdown.classList.remove('open');
    bgMenuBtn.classList.remove('active');
  }
});

bgOptions.forEach((btn) => {
  btn.addEventListener('click', () => {
    bgOptions.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentBgMode = btn.dataset.bg;
    bgDropdown.classList.remove('open');
    bgMenuBtn.classList.remove('active');
  });
});

// --- CONFIGURACIÓN DEL CANVAS ---
let width, height;
function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// --- PALETA RICA Y PROFUNDA (Marrón, Rojo Oscuro, Dorado/Ámbar, Gris Cálido, Verde Bosque Oscuro) ---
// Cada estado define colores profundos y atmosféricos (H = matiz, S = saturación, L = luminosidad)
const richPalettes = [
  // 1. Dorado / Ámbar sobre gris pizarra oscuro (Estilo Bokeh clásico)
  { h: 36, s: 88, l: 52, bgH: 205, bgS: 26, bgL: 11, accentH: 24, accentS: 65, accentL: 28 },
  // 2. Marrón cálido / Café tostado y cobre
  { h: 25, s: 72, l: 42, bgH: 22, bgS: 32, bgL: 10, accentH: 32, accentS: 75, accentL: 34 },
  // 3. Rojo oscuro / Borgoña y terracota profunda
  { h: 6, s: 74, l: 38, bgH: 355, bgS: 28, bgL: 9, accentH: 18, accentS: 70, accentL: 30 },
  // 4. Verde bosque oscuro con destellos dorado viejo
  { h: 42, s: 80, l: 48, bgH: 145, bgS: 26, bgL: 10, accentH: 130, accentS: 32, accentL: 20 },
  // 5. Gris humo cálido y bronce suave
  { h: 32, s: 45, l: 46, bgH: 30, bgS: 12, bgL: 12, accentH: 26, accentS: 38, accentL: 24 }
];

let currentPaletteIndex = 0;
let nextPaletteIndex = 1;
let colorTransitionProgress = 0;
const transitionSpeed = 0.0018;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpHue(h1, h2, t) {
  let diff = h2 - h1;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return (h1 + diff * t + 360) % 360;
}

function getCurrentPalette() {
  const p1 = richPalettes[currentPaletteIndex];
  const p2 = richPalettes[nextPaletteIndex];
  const t = colorTransitionProgress;
  return {
    h: lerpHue(p1.h, p2.h, t),
    s: lerp(p1.s, p2.s, t),
    l: lerp(p1.l, p2.l, t),
    bgH: lerpHue(p1.bgH, p2.bgH, t),
    bgS: lerp(p1.bgS, p2.bgS, t),
    bgL: lerp(p1.bgL, p2.bgL, t),
    accentH: lerpHue(p1.accentH, p2.accentH, t),
    accentS: lerp(p1.accentS, p2.accentS, t),
    accentL: lerp(p1.accentL, p2.accentL, t)
  };
}

// ==========================================
// 1. MODO BOKEH (DEFAULT)
// ==========================================
let particles = [];
class BokehParticle {
  constructor() { this.reset(true); }
  reset(initial = false) {
    this.x = Math.random() * width;
    this.y = initial ? Math.random() * height : height + 50;
    const sizeType = Math.random();
    if (sizeType < 0.6) {
      this.radius = Math.random() * 3 + 1;
      this.baseAlpha = Math.random() * 0.6 + 0.4;
    } else if (sizeType < 0.9) {
      this.radius = Math.random() * 14 + 6;
      this.baseAlpha = Math.random() * 0.35 + 0.15;
    } else {
      this.radius = Math.random() * 28 + 18;
      this.baseAlpha = Math.random() * 0.15 + 0.05;
    }
    this.vx = (Math.random() - 0.4) * 0.25;
    this.vy = -(Math.random() * 0.35 + 0.1);
    this.hueOffset = (Math.random() - 0.5) * 18;
    this.pulseSpeed = Math.random() * 0.015 + 0.005;
    this.pulsePhase = Math.random() * Math.PI * 2;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.pulsePhase += this.pulseSpeed;
    if (this.y < -60 || this.x < -60 || this.x > width + 60) this.reset(false);
  }
  draw(pal) {
    const currentAlpha = this.baseAlpha * (0.75 + 0.25 * Math.sin(this.pulsePhase));
    const particleHue = (pal.h + this.hueOffset + 360) % 360;
    ctx.save();
    ctx.beginPath();
    const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
    gradient.addColorStop(0, `hsla(${particleHue}, ${pal.s}%, ${Math.min(82, pal.l + 26)}%, ${currentAlpha})`);
    gradient.addColorStop(0.75, `hsla(${particleHue}, ${pal.s}%, ${pal.l}%, ${currentAlpha * 0.85})`);
    gradient.addColorStop(1, `hsla(${particleHue}, ${pal.s}%, ${Math.max(20, pal.l - 15)}%, 0)`);
    ctx.fillStyle = gradient;
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
for (let i = 0; i < 140; i++) particles.push(new BokehParticle());

function renderBokeh(pal) {
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, `hsl(${pal.bgH}, ${pal.bgS}%, ${pal.bgL + 6}%)`);
  bgGrad.addColorStop(0.5, `hsl(${pal.bgH}, ${pal.bgS}%, ${pal.bgL}%)`);
  bgGrad.addColorStop(1, `hsl(${pal.bgH}, ${pal.bgS}%, ${Math.max(4, pal.bgL - 5)}%)`);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const beamGrad = ctx.createRadialGradient(
    width * 0.05, height * 0.05, 10,
    width * 0.35, height * 0.45, Math.max(width, height) * 0.85
  );
  beamGrad.addColorStop(0, `hsla(${(pal.h + 8) % 360}, 95%, ${Math.min(85, pal.l + 32)}%, 0.52)`);
  beamGrad.addColorStop(0.28, `hsla(${pal.h}, ${pal.s}%, ${pal.l}%, 0.24)`);
  beamGrad.addColorStop(0.65, `hsla(${pal.accentH}, ${pal.accentS}%, ${pal.accentL}%, 0.08)`);
  beamGrad.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, 0, width, height);

  for (let p of particles) {
    p.update();
    p.draw(pal);
  }
  ctx.restore();
}

// ==========================================
// 2. MESH GRADIENTS (Tonos profundos: marrón, rojo oscuro, dorado, verde oscuro, gris)
// ==========================================
function renderMeshGradient(pal) {
  // Base oscura atmosférica
  ctx.fillStyle = `hsl(${pal.bgH}, ${pal.bgS}%, ${pal.bgL + 3}%)`;
  ctx.fillRect(0, 0, width, height);

  const orbs = [
    // Mancha principal cálida (dorado / marrón / rojo oscuro)
    { x: 0.24 + 0.16 * Math.sin(time * 0.35), y: 0.28 + 0.14 * Math.cos(time * 0.3), r: 0.68, h: pal.h, s: pal.s, l: pal.l - 12 },
    // Mancha marrón tierra / cobre
    { x: 0.78 + 0.14 * Math.cos(time * 0.28), y: 0.26 + 0.18 * Math.sin(time * 0.4), r: 0.65, h: 25, s: 65, l: 26 },
    // Mancha rojo oscuro / borgoña
    { x: 0.28 + 0.18 * Math.cos(time * 0.42), y: 0.78 + 0.12 * Math.sin(time * 0.28), r: 0.72, h: 5, s: 68, l: 22 },
    // Mancha verde bosque / oliva muy oscuro
    { x: 0.76 + 0.15 * Math.sin(time * 0.32), y: 0.74 + 0.14 * Math.cos(time * 0.38), r: 0.68, h: 138, s: 32, l: 17 },
    // Bruma gris cálido suave
    { x: 0.5 + 0.14 * Math.sin(time * 0.22), y: 0.5 + 0.14 * Math.cos(time * 0.25), r: 0.6, h: 32, s: 18, l: 25 }
  ];

  const maxDim = Math.max(width, height);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  orbs.forEach((orb) => {
    const cx = orb.x * width;
    const cy = orb.y * height;
    const radius = orb.r * maxDim;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, `hsla(${orb.h}, ${orb.s}%, ${orb.l}%, 0.75)`);
    grad.addColorStop(0.55, `hsla(${orb.h}, ${orb.s}%, ${orb.l * 0.8}%, 0.32)`);
    grad.addColorStop(1, `hsla(${orb.h}, ${orb.s}%, ${orb.l}%, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  });
  ctx.restore();
}

// ==========================================
// 3. WATERCOLOR WASHES (Acuarela oscura en tonos tierra, sepia, borgoña y oliva)
// ==========================================
const watercolorBlobs = Array.from({ length: 20 }, (_, i) => {
  // Distribuir pigmentos entre marrón, dorado, rojo oscuro, verde oscuro y gris
  const fixedHues = [26, 38, 6, 135, 30];
  return {
    baseX: (i % 5) / 4,
    baseY: Math.floor(i / 5) / 3,
    speedX: 0.12 + (i % 5) * 0.03,
    speedY: 0.1 + (i % 4) * 0.04,
    phase: i * 1.3,
    scale: 0.3 + (i % 4) * 0.08,
    pigmentHue: fixedHues[i % fixedHues.length],
    alpha: 0.14 + (i % 3) * 0.04
  };
});

function renderWatercolor(pal) {
  // Base de papel oscuro cálido / sepia carbón
  ctx.fillStyle = `hsl(${pal.bgH}, ${pal.bgS}%, ${pal.bgL + 2}%)`;
  ctx.fillRect(0, 0, width, height);

  const maxDim = Math.max(width, height);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  watercolorBlobs.forEach((b, idx) => {
    const cx = (b.baseX + 0.13 * Math.sin(time * b.speedX + b.phase)) * width;
    const cy = (b.baseY + 0.13 * Math.cos(time * b.speedY + b.phase)) * height;
    const r = b.scale * maxDim;
    // Mezclar ligeramente el pigmento propio con el matiz activo
    const h = lerpHue(b.pigmentHue, pal.h, 0.45);
    const sat = idx % 5 === 4 ? 18 : 58; // Uno de cada 5 en gris cálido
    const lum = idx % 5 === 3 ? 22 : 32; // Verde oscuro más profundo

    for (let layer = 0; layer < 2; layer++) {
      const offsetX = Math.sin(b.phase + layer) * 26;
      const offsetY = Math.cos(b.phase + layer) * 26;
      const grad = ctx.createRadialGradient(cx + offsetX, cy + offsetY, r * 0.1, cx + offsetX, cy + offsetY, r);
      grad.addColorStop(0, `hsla(${h}, ${sat}%, ${lum + 6}%, ${b.alpha})`);
      grad.addColorStop(0.65, `hsla(${h}, ${sat}%, ${lum}%, ${b.alpha * 0.7})`);
      grad.addColorStop(0.88, `hsla(${h}, ${sat + 8}%, ${lum - 5}%, ${b.alpha * 0.45})`);
      grad.addColorStop(1, `hsla(${h}, ${sat}%, ${lum}%, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx + offsetX, cy + offsetY, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

// ==========================================
// 4. FROSTED & RIBBED GLASS (Lluvia detrás de un vidrio esmerilado)
// ==========================================
// Textura granulada del vidrio esmerilado
const frostCanvas = document.createElement('canvas');
frostCanvas.width = 180;
frostCanvas.height = 180;
const fCtx = frostCanvas.getContext('2d');
const fData = fCtx.createImageData(180, 180);
for (let i = 0; i < fData.data.length; i += 4) {
  const v = 130 + (Math.random() - 0.5) * 80;
  fData.data[i] = v;
  fData.data[i + 1] = v;
  fData.data[i + 2] = v;
  fData.data[i + 3] = 20;
}
fCtx.putImageData(fData, 0, 0);
const frostPattern = ctx.createPattern(frostCanvas, 'repeat');

// Gotas de lluvia cayendo y deslizándose por el cristal
class RainDrop {
  constructor() {
    this.reset(true);
  }
  reset(initial = false) {
    this.x = Math.random() * width;
    this.y = initial ? Math.random() * height : -40;
    this.radius = Math.random() * 2.6 + 1.1;
    // Algunas gotas son rápidas (escurren) y otras son microgotas adheridas
    this.isSliding = Math.random() < 0.45;
    this.vy = this.isSliding ? (Math.random() * 1.8 + 0.9) : (Math.random() * 0.15 + 0.02);
    this.vx = (Math.random() - 0.5) * 0.15;
    this.trailLength = this.isSliding ? (Math.random() * 55 + 25) : 0;
    this.wobble = Math.random() * Math.PI * 2;
  }
  update() {
    this.wobble += 0.05;
    this.y += this.vy;
    if (this.isSliding) {
      this.x += Math.sin(this.wobble) * 0.25 + this.vx;
    }
    if (this.y - this.trailLength > height + 30) {
      this.reset(false);
    }
  }
  draw(pal) {
    ctx.save();
    // 1. Estela húmeda transparente detrás de las gotas que escurren
    if (this.isSliding && this.trailLength > 0) {
      const trailGrad = ctx.createLinearGradient(this.x, this.y - this.trailLength, this.x, this.y);
      trailGrad.addColorStop(0, 'rgba(255, 245, 230, 0)');
      trailGrad.addColorStop(1, 'rgba(255, 245, 230, 0.14)');
      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = this.radius * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(this.x, this.y - this.trailLength);
      ctx.lineTo(this.x, this.y);
      ctx.stroke();
    }

    // 2. Cuerpo de la gota refractando la luz cálida del fondo
    const dropGrad = ctx.createRadialGradient(
      this.x - this.radius * 0.3, this.y - this.radius * 0.3, this.radius * 0.1,
      this.x, this.y, this.radius
    );
    dropGrad.addColorStop(0, `hsla(${pal.h}, 85%, 82%, 0.55)`);
    dropGrad.addColorStop(0.7, `hsla(${pal.h}, 60%, 45%, 0.22)`);
    dropGrad.addColorStop(1, 'rgba(10, 12, 15, 0.35)');

    ctx.fillStyle = dropGrad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

const rainDrops = Array.from({ length: 160 }, () => new RainDrop());

function renderGlass(pal) {
  // 1. Ambiente exterior oscuro detrás del vidrio (noche lluviosa con luces cálidas lejanas)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, `hsl(${pal.bgH}, ${pal.bgS}%, ${pal.bgL + 4}%)`);
  bgGrad.addColorStop(0.55, `hsl(${pal.bgH}, ${pal.bgS}%, ${pal.bgL}%)`);
  bgGrad.addColorStop(1, `hsl(${pal.bgH}, ${pal.bgS}%, ${Math.max(4, pal.bgL - 4)}%)`);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Focos de luz cálida muy desenfocados detrás del vidrio empañado (farolas / ventanas)
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const distantLights = [
    { x: 0.22, y: 0.35, r: 0.38, h: pal.h, a: 0.32 },
    { x: 0.72, y: 0.28, r: 0.45, h: 25, a: 0.26 },
    { x: 0.48, y: 0.65, r: 0.42, h: 8, a: 0.22 },
    { x: 0.82, y: 0.72, r: 0.32, h: 38, a: 0.24 }
  ];
  const maxDim = Math.max(width, height);
  distantLights.forEach((lt, i) => {
    const lx = (lt.x + 0.04 * Math.sin(time * 0.2 + i)) * width;
    const ly = (lt.y + 0.03 * Math.cos(time * 0.25 + i)) * height;
    const rad = lt.r * maxDim;
    const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, rad);
    g.addColorStop(0, `hsla(${lt.h}, 80%, 52%, ${lt.a})`);
    g.addColorStop(0.5, `hsla(${lt.h}, 70%, 35%, ${lt.a * 0.45})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  });
  ctx.restore();

  // 3. Vaho / condensación translúcida del vidrio esmerilado
  ctx.fillStyle = 'rgba(210, 215, 220, 0.045)';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.fillStyle = frostPattern;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // 4. Gotas de lluvia cayendo sobre el cristal
  for (let drop of rainDrops) {
    drop.update();
    drop.draw(pal);
  }
}

// ==========================================
// 5. CLAYMORPHISM (Formas 3D suaves en marrón, rojo oscuro, dorado, verde oscuro y gris)
// ==========================================
function drawClayBlob(cx, cy, rx, ry, rot, lightHsl, midHsl, darkHsl) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetX = 14;
  ctx.shadowOffsetY = 22;

  ctx.beginPath();
  const points = 8;
  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const nextAngle = ((i + 1) / points) * Math.PI * 2;
    const r1 = 1 + 0.11 * Math.sin(angle * 3 + time * 0.55);
    const r2 = 1 + 0.11 * Math.sin(nextAngle * 3 + time * 0.55);
    const x1 = Math.cos(angle) * rx * r1;
    const y1 = Math.sin(angle) * ry * r1;
    const x2 = Math.cos(nextAngle) * rx * r2;
    const y2 = Math.sin(nextAngle) * ry * r2;
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    if (i === 0) ctx.moveTo(midX, midY);
    else ctx.quadraticCurveTo(x1, y1, midX, midY);
  }
  ctx.closePath();

  const clayGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
  clayGrad.addColorStop(0, lightHsl);
  clayGrad.addColorStop(0.5, midHsl);
  clayGrad.addColorStop(1, darkHsl);

  ctx.fillStyle = clayGrad;
  ctx.fill();
  ctx.restore();
}

function renderClaymorphism(pal) {
  // Fondo gris carbón cálido oscuro
  ctx.fillStyle = `hsl(${pal.bgH}, ${Math.min(20, pal.bgS)}%, 13%)`;
  ctx.fillRect(0, 0, width, height);

  // Forma 1: Rojo oscuro / Borgoña mate
  drawClayBlob(
    width * 0.12, height * 0.16,
    width * 0.24, height * 0.25,
    0.18 * Math.sin(time * 0.28),
    `hsl(${lerpHue(6, pal.h, 0.3)}, 58%, 36%)`,
    `hsl(${lerpHue(6, pal.h, 0.3)}, 55%, 26%)`,
    `hsl(${lerpHue(6, pal.h, 0.3)}, 50%, 16%)`
  );

  // Forma 2: Verde bosque oscuro suave
  drawClayBlob(
    width * 0.08, height * 0.68,
    width * 0.27, height * 0.36,
    -0.14 * Math.cos(time * 0.24),
    `hsl(140, 28%, 28%)`,
    `hsl(140, 26%, 20%)`,
    `hsl(140, 24%, 13%)`
  );

  // Forma 3: Marrón cálido / Cuero tostado
  drawClayBlob(
    width * 0.88, height * 0.18,
    width * 0.26, height * 0.24,
    0.15 * Math.cos(time * 0.3),
    `hsl(26, 48%, 38%)`,
    `hsl(26, 45%, 28%)`,
    `hsl(26, 42%, 17%)`
  );

  // Forma 4: Dorado / Ámbar apagado
  drawClayBlob(
    width * 0.9, height * 0.88,
    width * 0.22, height * 0.22,
    -0.18 * Math.sin(time * 0.32),
    `hsl(${pal.h}, 65%, 44%)`,
    `hsl(${pal.h}, 60%, 32%)`,
    `hsl(${pal.h}, 55%, 19%)`
  );

  // Líneas orgánicas minimalistas en dorado y gris cálido
  ctx.save();
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  ctx.strokeStyle = `hsla(32, 22%, 45%, 0.45)`;
  ctx.beginPath();
  ctx.moveTo(width * 0.55, 0);
  ctx.bezierCurveTo(
    width * 0.65, height * 0.18 + 18 * Math.sin(time * 0.35),
    width * 0.42, height * 0.28,
    width * 0.72, height * 0.32
  );
  ctx.quadraticCurveTo(width * 0.9, height * 0.34, width, height * 0.42);
  ctx.stroke();

  ctx.strokeStyle = `hsla(${pal.h}, 65%, 48%, 0.45)`;
  ctx.beginPath();
  ctx.moveTo(width * 0.6, height);
  ctx.quadraticCurveTo(
    width * 0.72, height * 0.82 + 14 * Math.cos(time * 0.35),
    width, height * 0.78
  );
  ctx.stroke();
  ctx.restore();
}

// ==========================================
// BUCLE PRINCIPAL DE ANIMACIÓN
// ==========================================
function animate() {
  time += 0.016;

  colorTransitionProgress += transitionSpeed;
  if (colorTransitionProgress >= 1) {
    colorTransitionProgress = 0;
    currentPaletteIndex = nextPaletteIndex;
    nextPaletteIndex = (nextPaletteIndex + 1) % richPalettes.length;
  }

  const pal = getCurrentPalette();

  switch (currentBgMode) {
    case 'mesh':
      renderMeshGradient(pal);
      break;
    case 'watercolor':
      renderWatercolor(pal);
      break;
    case 'glass':
      renderGlass(pal);
      break;
    case 'clay':
      renderClaymorphism(pal);
      break;
    case 'bokeh':
    default:
      renderBokeh(pal);
      break;
  }

  requestAnimationFrame(animate);
}

animate();
