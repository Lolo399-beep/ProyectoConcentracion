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
    brightnessOverlay.style.backgroundColor = `rgba(255, 240, 210, ${lightness})`;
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

// --- CONFIGURACIÓN DEL CANVAS Y PALETA CÁLIDA ---
let width, height;
const warmHues = [350, 12, 25, 38, 46, 30, 15];
let currentPaletteIndex = 0;
let nextPaletteIndex = 1;
let colorTransitionProgress = 0;
const transitionSpeed = 0.0022;

function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function lerpHue(h1, h2, t) {
  let diff = h2 - h1;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return (h1 + diff * t + 360) % 360;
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
    this.hueOffset = (Math.random() - 0.5) * 24;
    this.pulseSpeed = Math.random() * 0.015 + 0.005;
    this.pulsePhase = Math.random() * Math.PI * 2;
  }
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.pulsePhase += this.pulseSpeed;
    if (this.y < -60 || this.x < -60 || this.x > width + 60) this.reset(false);
  }
  draw(baseHue) {
    const currentAlpha = this.baseAlpha * (0.75 + 0.25 * Math.sin(this.pulsePhase));
    const particleHue = (baseHue + this.hueOffset + 360) % 360;
    ctx.save();
    ctx.beginPath();
    const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
    gradient.addColorStop(0, `hsla(${particleHue}, 95%, 78%, ${currentAlpha})`);
    gradient.addColorStop(0.75, `hsla(${particleHue}, 90%, 60%, ${currentAlpha * 0.85})`);
    gradient.addColorStop(1, `hsla(${particleHue}, 85%, 50%, 0)`);
    ctx.fillStyle = gradient;
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
for (let i = 0; i < 140; i++) particles.push(new BokehParticle());

function renderBokeh(baseHue) {
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#1e2c38');
  bgGrad.addColorStop(0.5, '#121d26');
  bgGrad.addColorStop(1, '#090e13');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const beamGrad = ctx.createRadialGradient(
    width * 0.05, height * 0.05, 10,
    width * 0.35, height * 0.45, Math.max(width, height) * 0.85
  );
  beamGrad.addColorStop(0, `hsla(${(baseHue + 10) % 360}, 100%, 88%, 0.55)`);
  beamGrad.addColorStop(0.25, `hsla(${baseHue}, 95%, 65%, 0.25)`);
  beamGrad.addColorStop(0.6, `hsla(${baseHue}, 85%, 45%, 0.08)`);
  beamGrad.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, 0, width, height);

  for (let p of particles) {
    p.update();
    p.draw(baseHue);
  }
  ctx.restore();
}

// ==========================================
// 2. MESH GRADIENTS (Degradados fluidos)
// ==========================================
function renderMeshGradient(baseHue) {
  // Base pastel cálida suave
  ctx.fillStyle = `hsl(${(baseHue + 15) % 360}, 45%, 86%)`;
  ctx.fillRect(0, 0, width, height);

  const orbs = [
    { x: 0.25 + 0.18 * Math.sin(time * 0.4), y: 0.3 + 0.15 * Math.cos(time * 0.35), r: 0.65, h: baseHue, s: 75, l: 74 },
    { x: 0.78 + 0.15 * Math.cos(time * 0.3), y: 0.28 + 0.2 * Math.sin(time * 0.45), r: 0.6, h: (baseHue + 28) % 360, s: 80, l: 78 },
    { x: 0.3 + 0.2 * Math.cos(time * 0.5), y: 0.8 + 0.12 * Math.sin(time * 0.3), r: 0.7, h: (baseHue - 22 + 360) % 360, s: 72, l: 75 },
    { x: 0.75 + 0.16 * Math.sin(time * 0.38), y: 0.75 + 0.15 * Math.cos(time * 0.42), r: 0.65, h: (baseHue + 42) % 360, s: 85, l: 82 },
    // Toque sutil lavanda/malva como en la imagen de referencia
    { x: 0.18 + 0.1 * Math.sin(time * 0.25), y: 0.45 + 0.15 * Math.cos(time * 0.28), r: 0.55, h: (baseHue - 55 + 360) % 360, s: 42, l: 76 }
  ];

  const maxDim = Math.max(width, height);
  orbs.forEach((orb) => {
    const cx = orb.x * width;
    const cy = orb.y * height;
    const radius = orb.r * maxDim;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    grad.addColorStop(0, `hsla(${orb.h}, ${orb.s}%, ${orb.l}%, 0.85)`);
    grad.addColorStop(0.55, `hsla(${orb.h}, ${orb.s}%, ${orb.l}%, 0.35)`);
    grad.addColorStop(1, `hsla(${orb.h}, ${orb.s}%, ${orb.l}%, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  });
}

// ==========================================
// 3. WATERCOLOR WASHES (Acuarela orgánica)
// ==========================================
const watercolorBlobs = Array.from({ length: 18 }, (_, i) => ({
  baseX: (i % 6) / 5,
  baseY: Math.floor(i / 6) / 2,
  speedX: 0.15 + (i % 5) * 0.04,
  speedY: 0.12 + (i % 4) * 0.05,
  phase: i * 1.1,
  scale: 0.28 + (i % 4) * 0.08,
  hueShift: (i % 5) * 14 - 24,
  alpha: 0.16 + (i % 3) * 0.05
}));

function renderWatercolor(baseHue) {
  // Papel texturizado cálido claro
  ctx.fillStyle = `hsl(${(baseHue + 20) % 360}, 38%, 90%)`;
  ctx.fillRect(0, 0, width, height);

  const maxDim = Math.max(width, height);
  watercolorBlobs.forEach((b) => {
    const cx = (b.baseX + 0.14 * Math.sin(time * b.speedX + b.phase)) * width;
    const cy = (b.baseY + 0.14 * Math.cos(time * b.speedY + b.phase)) * height;
    const r = b.scale * maxDim;
    const h = (baseHue + b.hueShift + 360) % 360;

    // Varias capas superpuestas por mancha para simular pigmento de acuarela
    for (let layer = 0; layer < 2; layer++) {
      const offsetX = Math.sin(b.phase + layer) * 28;
      const offsetY = Math.cos(b.phase + layer) * 28;
      const grad = ctx.createRadialGradient(cx + offsetX, cy + offsetY, r * 0.1, cx + offsetX, cy + offsetY, r);
      grad.addColorStop(0, `hsla(${h}, 68%, 74%, ${b.alpha})`);
      grad.addColorStop(0.65, `hsla(${h}, 62%, 78%, ${b.alpha * 0.7})`);
      grad.addColorStop(0.88, `hsla(${h}, 70%, 68%, ${b.alpha * 0.45})`); // Borde de pigmento acumulado
      grad.addColorStop(1, `hsla(${h}, 60%, 80%, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx + offsetX, cy + offsetY, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

// ==========================================
// 4. FROSTED & RIBBED GLASS (Cristal estriado y esmerilado)
// ==========================================
// Textura de grano pregenerada para rendimiento fluido
const grainCanvas = document.createElement('canvas');
grainCanvas.width = 160;
grainCanvas.height = 160;
const gCtx = grainCanvas.getContext('2d');
const gData = gCtx.createImageData(160, 160);
for (let i = 0; i < gData.data.length; i += 4) {
  const v = 128 + (Math.random() - 0.5) * 65;
  gData.data[i] = v;
  gData.data[i + 1] = v;
  gData.data[i + 2] = v;
  gData.data[i + 3] = 22;
}
gCtx.putImageData(gData, 0, 0);
const grainPattern = ctx.createPattern(grainCanvas, 'repeat');

function renderGlass(baseHue) {
  // Fondo luminoso cálido difuminado detrás del vidrio
  const baseGrad = ctx.createLinearGradient(0, 0, width, height);
  baseGrad.addColorStop(0, `hsl(${(baseHue + 25) % 360}, 65%, 84%)`);
  baseGrad.addColorStop(0.5, `hsl(${baseHue}, 62%, 66%)`);
  baseGrad.addColorStop(1, `hsl(${(baseHue - 18 + 360) % 360}, 58%, 48%)`);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Luces suaves moviéndose detrás del vidrio
  const glowX = width * (0.5 + 0.35 * Math.sin(time * 0.35));
  const glowY = height * (0.35 + 0.25 * Math.cos(time * 0.28));
  const glowGrad = ctx.createRadialGradient(glowX, glowY, 20, glowX, glowY, Math.max(width, height) * 0.7);
  glowGrad.addColorStop(0, `hsla(${(baseHue + 35) % 360}, 95%, 90%, 0.75)`);
  glowGrad.addColorStop(1, 'hsla(0, 0%, 100%, 0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, width, height);

  // Estrías verticales de cristal acanalado (Ribbed Glass)
  const ribWidth = 28;
  const shift = (time * 12) % ribWidth;
  for (let x = -ribWidth + shift; x < width + ribWidth; x += ribWidth) {
    const ribGrad = ctx.createLinearGradient(x, 0, x + ribWidth, 0);
    ribGrad.addColorStop(0, 'rgba(255, 255, 255, 0.02)');
    ribGrad.addColorStop(0.35, 'rgba(255, 250, 240, 0.16)');
    ribGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.03)');
    ribGrad.addColorStop(1, 'rgba(40, 25, 15, 0.08)');
    ctx.fillStyle = ribGrad;
    ctx.fillRect(x, 0, ribWidth, height);
  }

  // Capa de grano esmerilado (Frosted Glass)
  ctx.save();
  ctx.fillStyle = grainPattern;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

// ==========================================
// 5. CLAYMORPHISM (Formas orgánicas 3D suaves)
// ==========================================
function drawClayBlob(cx, cy, rx, ry, rot, fillHsl, lightHsl, shadowHsl) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  // Sombra exterior flotante
  ctx.shadowColor = shadowHsl;
  ctx.shadowBlur = 38;
  ctx.shadowOffsetX = 14;
  ctx.shadowOffsetY = 22;

  ctx.beginPath();
  const points = 8;
  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const nextAngle = ((i + 1) / points) * Math.PI * 2;
    const r1 = 1 + 0.12 * Math.sin(angle * 3 + time * 0.6);
    const r2 = 1 + 0.12 * Math.sin(nextAngle * 3 + time * 0.6);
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

  // Degradado de volumen tipo arcilla suave
  const clayGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
  clayGrad.addColorStop(0, lightHsl);
  clayGrad.addColorStop(0.5, fillHsl);
  clayGrad.addColorStop(1, shadowHsl);

  ctx.fillStyle = clayGrad;
  ctx.fill();
  ctx.restore();
}

function renderClaymorphism(baseHue) {
  // Fondo crema cálido minimalista
  ctx.fillStyle = `hsl(${(baseHue + 28) % 360}, 36%, 91%)`;
  ctx.fillRect(0, 0, width, height);

  // Formas orgánicas estilo Claymorphism en las esquinas
  drawClayBlob(
    width * 0.12, height * 0.15,
    width * 0.24, height * 0.26,
    0.2 * Math.sin(time * 0.3),
    `hsl(${baseHue}, 75%, 78%)`,
    `hsl(${baseHue}, 85%, 88%)`,
    `hsla(${baseHue}, 55%, 55%, 0.28)`
  );

  drawClayBlob(
    width * 0.08, height * 0.65,
    width * 0.28, height * 0.38,
    -0.15 * Math.cos(time * 0.25),
    `hsl(${(baseHue + 18) % 360}, 45%, 72%)`,
    `hsl(${(baseHue + 18) % 360}, 55%, 83%)`,
    `hsla(${(baseHue + 18) % 360}, 35%, 45%, 0.25)`
  );

  drawClayBlob(
    width * 0.88, height * 0.16,
    width * 0.26, height * 0.24,
    0.15 * Math.cos(time * 0.32),
    `hsl(${(baseHue - 12 + 360) % 360}, 52%, 68%)`,
    `hsl(${(baseHue - 12 + 360) % 360}, 62%, 80%)`,
    `hsla(${(baseHue - 12 + 360) % 360}, 40%, 42%, 0.25)`
  );

  drawClayBlob(
    width * 0.9, height * 0.88,
    width * 0.22, height * 0.22,
    -0.2 * Math.sin(time * 0.35),
    `hsl(${(baseHue + 34) % 360}, 78%, 80%)`,
    `hsl(${(baseHue + 34) % 360}, 88%, 90%)`,
    `hsla(${(baseHue + 34) % 360}, 55%, 55%, 0.25)`
  );

  // Líneas curvas minimalistas flotantes (como en la referencia)
  ctx.save();
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';

  ctx.strokeStyle = `hsla(${(baseHue + 15) % 360}, 45%, 65%, 0.55)`;
  ctx.beginPath();
  ctx.moveTo(width * 0.55, 0);
  ctx.bezierCurveTo(
    width * 0.65, height * 0.18 + 20 * Math.sin(time * 0.4),
    width * 0.42, height * 0.28,
    width * 0.72, height * 0.32
  );
  ctx.quadraticCurveTo(width * 0.9, height * 0.34, width, height * 0.42);
  ctx.stroke();

  ctx.strokeStyle = `hsla(${baseHue}, 65%, 72%, 0.6)`;
  ctx.beginPath();
  ctx.moveTo(width * 0.6, height);
  ctx.quadraticCurveTo(
    width * 0.72, height * 0.82 + 15 * Math.cos(time * 0.4),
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
    nextPaletteIndex = (nextPaletteIndex + 1) % warmHues.length;
  }

  const currentBaseHue = lerpHue(
    warmHues[currentPaletteIndex],
    warmHues[nextPaletteIndex],
    colorTransitionProgress
  );

  switch (currentBgMode) {
    case 'mesh':
      renderMeshGradient(currentBaseHue);
      break;
    case 'watercolor':
      renderWatercolor(currentBaseHue);
      break;
    case 'glass':
      renderGlass(currentBaseHue);
      break;
    case 'clay':
      renderClaymorphism(currentBaseHue);
      break;
    case 'bokeh':
    default:
      renderBokeh(currentBaseHue);
      break;
  }

  requestAnimationFrame(animate);
}

animate();
