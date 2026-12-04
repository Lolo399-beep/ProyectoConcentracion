const canvas = document.getElementById('bokehCanvas');
const ctx = canvas.getContext('2d');
const brightnessSlider = document.getElementById('brightnessSlider');
const brightnessOverlay = document.getElementById('brightnessOverlay');

function updateBrightness(val) {
  const value = parseFloat(val); // Va de 0 a 2 (1 es el punto neutro)

  // Aplica filtro directo y además ajusta la capa para garantizar un cambio claro
  canvas.style.filter = `brightness(${value})`;

  if (!brightnessOverlay) return;

  if (value < 1) {
    // Oscurecer: si value es 0, opacidad negra 0.9; si es 1, opacidad 0
    const darkness = (1 - value) * 0.9;
    brightnessOverlay.style.backgroundColor = `rgba(0, 0, 0, ${darkness})`;
    brightnessOverlay.style.mixBlendMode = 'normal';
  } else {
    // Iluminar: si value es 2, añade luz cálida/blanca suave
    const lightness = (value - 1) * 0.45;
    brightnessOverlay.style.backgroundColor = `rgba(255, 240, 210, ${lightness})`;
    brightnessOverlay.style.mixBlendMode = 'screen';
  }
}

if (brightnessSlider) {
  brightnessSlider.addEventListener('input', (e) => {
    updateBrightness(e.target.value);
  });
  updateBrightness(brightnessSlider.value);
}

let width, height;
let particles = [];

const warmHues = [350, 12, 25, 38, 46, 30, 15];
let currentPaletteIndex = 0;
let nextPaletteIndex = 1;
let colorTransitionProgress = 0;
const transitionSpeed = 0.0025;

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

class BokehParticle {
  constructor() {
    this.reset(true);
  }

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

    if (this.y < -60 || this.x < -60 || this.x > width + 60) {
      this.reset(false);
    }
  }

  draw(baseHue) {
    const currentAlpha = this.baseAlpha * (0.75 + 0.25 * Math.sin(this.pulsePhase));
    const particleHue = (baseHue + this.hueOffset + 360) % 360;

    ctx.save();
    ctx.beginPath();
    
    const gradient = ctx.createRadialGradient(
      this.x, this.y, 0,
      this.x, this.y, this.radius
    );
    
    gradient.addColorStop(0, `hsla(${particleHue}, 95%, 78%, ${currentAlpha})`);
    gradient.addColorStop(0.75, `hsla(${particleHue}, 90%, 60%, ${currentAlpha * 0.85})`);
    gradient.addColorStop(1, `hsla(${particleHue}, 85%, 50%, 0)`);

    ctx.fillStyle = gradient;
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function initParticles() {
  particles = [];
  const count = Math.floor((width * height) / 8500);
  for (let i = 0; i < count; i++) {
    particles.push(new BokehParticle());
  }
}
initParticles();

function drawBackgroundAndLightBeam(baseHue) {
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
  ctx.restore();
}

function animate() {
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

  drawBackgroundAndLightBeam(currentBaseHue);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let p of particles) {
    p.update();
    p.draw(currentBaseHue);
  }
  ctx.restore();

  requestAnimationFrame(animate);
}

animate();
