const canvas = document.getElementById('bokehCanvas');
const ctx = canvas.getContext('2d');

let width, height;
let particles = [];

// Paleta de tonos cálidos en formato HSL (Matiz, Saturación, Luminosidad)
// Incluye: Rojo cálido (0), Naranja intenso (20), Ámbar/Dorado (38), Oro claro (48), Coral/Rosado cálido (345)
const warmHues = [350, 12, 25, 38, 46, 30, 15];
let currentPaletteIndex = 0;
let nextPaletteIndex = 1;
let colorTransitionProgress = 0;
const transitionSpeed = 0.0025; // Velocidad del cambio gradual de color

// Ajustar tamaño del canvas a la ventana
function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// Función para interpolar suavemente entre dos ángulos de color (Hue)
function lerpHue(h1, h2, t) {
  let diff = h2 - h1;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return (h1 + diff * t + 360) % 360;
}

// Clase para cada partícula Bokeh
class BokehParticle {
  constructor() {
    this.reset(true);
  }

  reset(initial = false) {
    this.x = Math.random() * width;
    this.y = initial ? Math.random() * height : height + 50;
    
    // Variedad de tamaños: desde motas de polvo diminutas hasta círculos grandes desenfocados
    const sizeType = Math.random();
    if (sizeType < 0.6) {
      this.radius = Math.random() * 3 + 1; // Motas pequeñas y brillantes
      this.blur = 0;
      this.baseAlpha = Math.random() * 0.6 + 0.4;
    } else if (sizeType < 0.9) {
      this.radius = Math.random() * 14 + 6; // Bokeh mediano
      this.blur = 2;
      this.baseAlpha = Math.random() * 0.35 + 0.15;
    } else {
      this.radius = Math.random() * 28 + 18; // Bokeh grande muy desenfocado
      this.blur = 6;
      this.baseAlpha = Math.random() * 0.15 + 0.05;
    }

    // Movimiento flotante muy suave (principalmente hacia arriba y ligeramente diagonal)
    this.vx = (Math.random() - 0.4) * 0.25;
    this.vy = -(Math.random() * 0.35 + 0.1);
    
    // Variación individual de tono para que no todas sean exactamente del mismo color
    this.hueOffset = (Math.random() - 0.5) * 24;
    
    // Ciclo de parpadeo suave
    this.pulseSpeed = Math.random() * 0.015 + 0.005;
    this.pulsePhase = Math.random() * Math.PI * 2;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.pulsePhase += this.pulseSpeed;

    // Si sale de la pantalla, reaparece suavemente
    if (this.y < -60 || this.x < -60 || this.x > width + 60) {
      this.reset(false);
    }
  }

  draw(baseHue) {
    // Calcular opacidad dinámica con el parpadeo
    const currentAlpha = this.baseAlpha * (0.75 + 0.25 * Math.sin(this.pulsePhase));
    const particleHue = (baseHue + this.hueOffset + 360) % 360;

    ctx.save();
    ctx.beginPath();
    
    // Degradado radial dentro de cada círculo para darle ese aspecto real de lente desenfocada
    const gradient = ctx.createRadialGradient(
      this.x, this.y, 0,
      this.x, this.y, this.radius
    );
    
    // Centro luminoso y borde suave
    gradient.addColorStop(0, `hsla(${particleHue}, 95%, 78%, ${currentAlpha})`);
    gradient.addColorStop(0.75, `hsla(${particleHue}, 90%, 60%, ${currentAlpha * 0.85})`);
    gradient.addColorStop(1, `hsla(${particleHue}, 85%, 50%, 0)`);

    ctx.fillStyle = gradient;
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Crear cantidad de partículas proporcional al tamaño de pantalla
function initParticles() {
  particles = [];
  const count = Math.floor((width * height) / 8500);
  for (let i = 0; i < count; i++) {
    particles.push(new BokehParticle());
  }
}
initParticles();

// Dibujar el fondo y el haz de luz diagonal de la esquina superior izquierda
function drawBackgroundAndLightBeam(baseHue) {
  // 1. Fondo degradado oscuro (azul pizarra oscuro a negro profundo)
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#1e2c38');
  bgGrad.addColorStop(0.5, '#121d26');
  bgGrad.addColorStop(1, '#090e13');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Haz de luz diagonal (efecto rayo de sol/foco desde arriba a la izquierda)
  ctx.save();
  // 'screen' mezcla la luz de forma realista sobre el fondo oscuro
  ctx.globalCompositeOperation = 'screen';

  const beamGrad = ctx.createRadialGradient(
    width * 0.05, height * 0.05, 10,
    width * 0.35, height * 0.45, Math.max(width, height) * 0.85
  );

  // Centro casi blanco cálido que se difumina hacia el color cálido activo
  beamGrad.addColorStop(0, `hsla(${(baseHue + 10) % 360}, 100%, 88%, 0.55)`);
  beamGrad.addColorStop(0.25, `hsla(${baseHue}, 95%, 65%, 0.25)`);
  beamGrad.addColorStop(0.6, `hsla(${baseHue}, 85%, 45%, 0.08)`);
  beamGrad.addColorStop(1, 'hsla(0, 0%, 0%, 0)');

  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

// Bucle principal de animación
function animate() {
  // Actualizar progreso de transición de color
  colorTransitionProgress += transitionSpeed;
  if (colorTransitionProgress >= 1) {
    colorTransitionProgress = 0;
    currentPaletteIndex = nextPaletteIndex;
    nextPaletteIndex = (nextPaletteIndex + 1) % warmHues.length;
  }

  // Obtener el matiz cálido actual interpolado
  const currentBaseHue = lerpHue(
    warmHues[currentPaletteIndex],
    warmHues[nextPaletteIndex],
    colorTransitionProgress
  );

  // Dibujar fondo y haz de luz
  drawBackgroundAndLightBeam(currentBaseHue);

  // Dibujar partículas con modo de fusión luminoso ('lighter' / 'screen')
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
