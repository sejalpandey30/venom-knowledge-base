/**
 * Canvas engine behind the snake cursor: a segmented body that trails the
 * pointer, slithers harder when the page scrolls, strikes on click, and coils
 * around the press point while the button is held.
 */

type Point = { x: number; y: number };
type Tone = 'pattern' | 'body' | 'venom' | 'patternHot';

interface Palette {
  dark: boolean;
  body: string;
  bodyShade: string;
  pattern: string;
  patternHot: string;
  highlight: string;
  eye: string;
  pupil: string;
  mouth: string;
  tongue: string;
  fang: string;
  venom: string;
  glow: string;
}

interface Particle {
  kind: 'scale' | 'venom' | 'ring';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rot: number;
  spin: number;
  tone: Tone;
}

export interface SnakeCursorHandle {
  destroy(): void;
}

const TAU = Math.PI * 2;
const SEGMENTS = 50;
const SPACING = 4.7;
const HEAD_SPRING = 300;
const HEAD_DAMPING = 27;
const MAX_HEAD_SPEED = 2600;
const IDLE_AFTER_MS = 1300;
const STRIKE_MS = 280;
const COIL_DELAY_MS = 140;
const MAX_PARTICLES = 140;
const PREY_SELECTOR =
  'a, button, [role="button"], input, select, textarea, summary, label, [data-snake-prey]';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function lerpAngle(from: number, to: number, amount: number): number {
  const diff = ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return from + diff * amount;
}

function readCssVar(style: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = style.getPropertyValue(name).trim();
  // Root tokens use light-dark(); canvas needs a resolved color.
  if (!value || value.includes('light-dark')) return fallback;
  return value;
}

function readPalette(): Palette {
  const root = document.documentElement;
  const dark = root.getAttribute('data-theme') === 'dark';
  const style = getComputedStyle(root);
  const accent = readCssVar(style, '--color-accent', dark ? '#c9f24f' : '#3a660d');
  const warning = readCssVar(style, '--color-warning', dark ? '#f6c453' : '#8a5a05');

  return dark
    ? {
        dark,
        body: accent,
        bodyShade: '#5d8b1f',
        pattern: '#0f1c07',
        patternHot: warning,
        highlight: '#f4ffd4',
        eye: warning,
        pupil: '#050a04',
        mouth: '#521519',
        tongue: '#ff6a55',
        fang: '#f8faf1',
        venom: accent,
        glow: accent,
      }
    : {
        dark,
        body: accent,
        bodyShade: '#203f08',
        pattern: '#0b1705',
        patternHot: warning,
        highlight: '#d6ea9d',
        eye: warning,
        pupil: '#0c1a12',
        mouth: '#6a1f20',
        tongue: '#c23b2e',
        fang: '#fbfcf5',
        venom: accent,
        glow: accent,
      };
}

export function createSnakeCursor(canvas: HTMLCanvasElement): SnakeCursorHandle {
  const context = canvas.getContext('2d');
  if (!context) return { destroy() {} };
  const ctx = context;

  let palette = readPalette();

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
  }
  resize();

  const pointer = {
    x: width * 0.5,
    y: height * 0.42,
    lastMove: performance.now() - IDLE_AFTER_MS,
    down: false,
    downAt: 0,
    downX: 0,
    downY: 0,
    prey: false,
  };

  const head = { x: pointer.x, y: pointer.y, vx: 0, vy: 0, angle: -Math.PI / 2 };

  const nodes: Point[] = [];
  for (let i = 0; i < SEGMENTS; i += 1) {
    nodes.push({
      x: head.x - Math.cos(head.angle) * i * SPACING,
      y: head.y - Math.sin(head.angle) * i * SPACING,
    });
  }

  const sx = new Float32Array(SEGMENTS);
  const sy = new Float32Array(SEGMENTS);
  const snx = new Float32Array(SEGMENTS);
  const sny = new Float32Array(SEGMENTS);
  const widths = new Float32Array(SEGMENTS);

  let phase = 0;
  let energy = 0;
  let constrict = 0;
  let coiling = false;
  let coilTime = 0;
  let coilStartAngle = 0;
  let preyMix = 0;
  let idleMix = 1;
  let time = 0;
  let currentSpeed = 0;
  let jawOpen = 0;
  let blinkCover = 0;
  let blinkStart = -10;
  let nextBlink = 2.4;
  let tongueExtent = 0;
  let tongueStart = -10;
  let nextTongue = 1.1;
  let shedAccum = 0;

  const strike = { active: false, t: 0, fired: false, dx: 0, dy: 0 };
  const particles: Particle[] = [];

  function pushParticle(particle: Particle) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push(particle);
  }

  function spawnScaleAtTail() {
    const tail = nodes[SEGMENTS - 1];
    const ahead = nodes[SEGMENTS - 3];
    pushParticle({
      kind: 'scale',
      x: tail.x + rand(-3, 3),
      y: tail.y + rand(-3, 3),
      vx: (tail.x - ahead.x) * 9 + rand(-30, 30),
      vy: (tail.y - ahead.y) * 9 + rand(-30, 30),
      life: 0,
      maxLife: rand(0.5, 1),
      size: rand(1.5, 3.6),
      rot: rand(0, TAU),
      spin: rand(-5, 5),
      tone: Math.random() < 0.65 ? 'pattern' : 'body',
    });
  }

  function spawnVenom() {
    const mouthX = head.x + Math.cos(head.angle) * 27;
    const mouthY = head.y + Math.sin(head.angle) * 27;
    for (let i = 0; i < 18; i += 1) {
      const angle = head.angle + rand(-0.34, 0.34);
      const speed = rand(160, 560);
      pushParticle({
        kind: 'venom',
        x: mouthX + rand(-2, 2),
        y: mouthY + rand(-2, 2),
        vx: Math.cos(angle) * speed + head.vx * 0.14,
        vy: Math.sin(angle) * speed + head.vy * 0.14,
        life: 0,
        maxLife: rand(0.34, 0.7),
        size: rand(1.1, 3.1),
        rot: rand(0, TAU),
        spin: 0,
        tone: Math.random() < 0.28 ? 'patternHot' : 'venom',
      });
    }
    pushParticle({
      kind: 'ring',
      x: mouthX,
      y: mouthY,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.34,
      size: 5,
      rot: 0,
      spin: 0,
      tone: 'venom',
    });
  }

  function startStrike() {
    if (strike.active) return;
    strike.active = true;
    strike.t = 0;
    strike.fired = false;
    strike.dx = Math.cos(head.angle);
    strike.dy = Math.sin(head.angle);
    head.vx += strike.dx * 1050;
    head.vy += strike.dy * 1050;
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.lastMove = performance.now();
    if (pointer.down) {
      pointer.downX = event.clientX;
      pointer.downY = event.clientY;
    }
    const target = event.target;
    pointer.prey = target instanceof Element && Boolean(target.closest(PREY_SELECTOR));
  }

  function onPointerDown(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    if (
      event.target instanceof Element &&
      event.target.closest('.snake-toggle, [data-snake-ignore]')
    ) {
      return;
    }
    pointer.down = true;
    pointer.downAt = performance.now();
    pointer.downX = event.clientX;
    pointer.downY = event.clientY;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.lastMove = performance.now();
    startStrike();
  }

  function endPress() {
    pointer.down = false;
    coiling = false;
  }

  function onMouseOut(event: MouseEvent) {
    if (!event.relatedTarget) pointer.lastMove = performance.now();
  }

  const scrollMemory = new WeakMap<EventTarget, number>();

  function onScroll(event: Event) {
    const target = event.target as EventTarget;
    let position: number;
    if (
      target instanceof Element &&
      target !== document.documentElement &&
      target !== document.body
    ) {
      position = target.scrollTop;
    } else {
      position = window.scrollY;
    }
    const previous = scrollMemory.get(target) ?? position;
    scrollMemory.set(target, position);

    const raw = position - previous;
    if (raw === 0) return;
    // Route changes reset scroll to the top; ignore that jump so it does not
    // read as a scroll gesture.
    if (Math.abs(raw) > 600) return;

    const delta = clamp(raw, -240, 240);
    energy = Math.min(1, energy + Math.abs(delta) * 0.0042 + 0.04);
    const burst = Math.min(2, Math.ceil(Math.abs(delta) / 55));
    for (let i = 0; i < burst; i += 1) spawnScaleAtTail();
  }

  function onResize() {
    resize();
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', endPress, { passive: true });
  window.addEventListener('pointercancel', endPress, { passive: true });
  window.addEventListener('blur', endPress);
  window.addEventListener('resize', onResize);
  window.addEventListener('mouseout', onMouseOut);
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });

  const themeObserver = new MutationObserver(() => {
    palette = readPalette();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  function updateSpine(dt: number) {
    const waveK = 0.44 + energy * 0.2 + constrict * 0.05;
    const amp =
      (1.4 + Math.min(currentSpeed, 1400) * 0.0035 + energy * 6.8 + constrict * 1.8 + preyMix * 0.8) *
      (1 - idleMix * 0.45);

    for (let i = 0; i < SEGMENTS; i += 1) {
      const prev = nodes[Math.max(0, i - 1)];
      const next = nodes[Math.min(SEGMENTS - 1, i + 1)];
      let tx = prev.x - next.x;
      let ty = prev.y - next.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len;
      ty /= len;
      const nx = -ty;
      const ny = tx;
      const t = i / (SEGMENTS - 1);
      const envelope =
        Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.01)), 0.72) * (1 + 0.35 * t);
      const wave =
        Math.sin(phase - i * waveK) * 0.78 +
        Math.sin(phase * 0.53 - i * waveK * 0.62 + 1.7) * 0.32;
      const lateral = wave * amp * envelope;
      sx[i] = nodes[i].x + nx * lateral;
      sy[i] = nodes[i].y + ny * lateral;
    }

    for (let i = 0; i < SEGMENTS; i += 1) {
      const prev = Math.max(0, i - 1);
      const next = Math.min(SEGMENTS - 1, i + 1);
      const tx = sx[prev] - sx[next];
      const ty = sy[prev] - sy[next];
      const len = Math.hypot(tx, ty) || 1;
      snx[i] = -ty / len;
      sny[i] = tx / len;
    }

    for (let i = 0; i < SEGMENTS; i += 1) {
      const t = i / (SEGMENTS - 1);
      let shape: number;
      if (t < 0.14) shape = 0.88 + 0.12 * Math.sin((t / 0.14) * Math.PI * 0.5);
      else shape = Math.max(0.09, 1 - Math.pow((t - 0.14) / 0.86, 2));
      const bulge =
        1 +
        Math.sin(phase * 1.2 - i * 0.34) * (0.045 + energy * 0.13 + constrict * 0.08) +
        energy * 0.06;
      widths[i] = Math.max(0.8, 9.4 * shape * bulge);
    }

    const targetAngle = Math.atan2(sy[0] - sy[3], sx[0] - sx[3]);
    head.angle = lerpAngle(head.angle, targetAngle, 1 - Math.exp(-dt * 20));
  }

  function update(dt: number, now: number) {
    time += dt;

    const idleTarget = !pointer.down && now - pointer.lastMove > IDLE_AFTER_MS ? 1 : 0;
    idleMix += (idleTarget - idleMix) * (1 - Math.exp(-dt * 6));
    preyMix += ((pointer.prey ? 1 : 0) - preyMix) * (1 - Math.exp(-dt * 9));

    energy *= Math.exp(-dt * 1.85);
    if (energy < 0.002) energy = 0;

    // Target: the pointer, or a tightening orbit around it while held.
    let targetX = pointer.x;
    let targetY = pointer.y;
    const pressFor = pointer.down ? now - pointer.downAt : 0;
    if (pointer.down && pressFor > COIL_DELAY_MS) {
      if (!coiling) {
        coiling = true;
        coilTime = 0;
        coilStartAngle = Math.atan2(head.y - pointer.downY, head.x - pointer.downX);
      }
      coilTime += dt;
      const radius = Math.min(15 + coilTime * 24, 34);
      const angle = coilStartAngle + coilTime * 7.2;
      targetX = pointer.downX + Math.cos(angle) * radius;
      targetY = pointer.downY + Math.sin(angle) * radius;
    } else if (coiling) {
      coiling = false;
    }
    const constrictTarget = coiling ? 1 : 0;
    constrict += (constrictTarget - constrict) * (1 - Math.exp(-dt * 9));

    if (idleMix > 0.01) {
      targetY += Math.sin(time * 1.7) * 0.9 * idleMix;
    }

    const dx = targetX - head.x;
    const dy = targetY - head.y;
    const stiffness = HEAD_SPRING + energy * 160 + constrict * 200;
    const damping = HEAD_DAMPING - energy * 5;
    let ax = dx * stiffness - head.vx * damping;
    let ay = dy * stiffness - head.vy * damping;

    const dist = Math.hypot(dx, dy);
    if (dist > 26 && idleMix < 0.5) {
      const weave = (2.5 + energy * 8 + preyMix * 1.5) * Math.min(1, dist / 140);
      const nx = -dy / dist;
      const ny = dx / dist;
      const sway = Math.sin(phase * 0.85) * weave * 14;
      ax += nx * sway;
      ay += ny * sway;
    }

    head.vx += ax * dt;
    head.vy += ay * dt;
    const maxSpeed = MAX_HEAD_SPEED * (1 + energy * 0.5);
    const headSpeed = Math.hypot(head.vx, head.vy);
    if (headSpeed > maxSpeed) {
      head.vx = (head.vx / headSpeed) * maxSpeed;
      head.vy = (head.vy / headSpeed) * maxSpeed;
    }
    head.x += head.vx * dt;
    head.y += head.vy * dt;

    currentSpeed = Math.hypot(head.vx, head.vy);
    const slitherRate =
      2.3 +
      Math.min(currentSpeed, 1800) * 0.0065 +
      energy * 17 +
      constrict * 5 +
      preyMix * 0.8;
    phase += dt * slitherRate * (1 - idleMix * 0.55);

    // Follow-the-leader chain with fixed segment spacing.
    nodes[0].x = head.x;
    nodes[0].y = head.y;
    const spacing = SPACING * (1 - constrict * 0.1) * (1 + energy * 0.035);
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 1; i < SEGMENTS; i += 1) {
        const prev = nodes[i - 1];
        const cur = nodes[i];
        let ddx = cur.x - prev.x;
        let ddy = cur.y - prev.y;
        const d = Math.hypot(ddx, ddy);
        if (d < 0.0001) {
          ddx = 1;
          ddy = 0;
        } else {
          ddx /= d;
          ddy /= d;
        }
        cur.x = prev.x + ddx * spacing;
        cur.y = prev.y + ddy * spacing;
      }
    }

    if (strike.active) {
      strike.t += dt * 1000;
      const progress = Math.min(strike.t / STRIKE_MS, 1);
      if (!strike.fired && progress > 0.36) {
        strike.fired = true;
        spawnVenom();
      }
      if (progress >= 1) strike.active = false;
    }

    if (time > nextBlink) {
      blinkStart = time;
      nextBlink = time + rand(2.2, 5.8);
    }
    const blinkRaw = (time - blinkStart) / 0.16;
    blinkCover = blinkRaw >= 0 && blinkRaw <= 1 ? Math.sin(blinkRaw * Math.PI) : 0;

    if (time > nextTongue) {
      tongueStart = time;
      const interval = 2.4 - preyMix * 1.55 - energy * 1.2 - Math.min(currentSpeed, 1400) * 0.0005;
      nextTongue = time + Math.max(0.24, interval + rand(0, 1.3));
    }
    const tongueRaw = (time - tongueStart) / 0.34;
    tongueExtent =
      tongueRaw >= 0 && tongueRaw <= 1 ? Math.pow(Math.sin(tongueRaw * Math.PI), 0.7) : 0;

    const strikeProgress = strike.active ? Math.min(strike.t / STRIKE_MS, 1) : 0;
    const strikeJaw = strike.active
      ? Math.sin(Math.min(strikeProgress * 1.25, 1) * Math.PI)
      : 0;
    jawOpen = Math.max(strikeJaw, energy * 0.18 + preyMix * 0.05);

    // Continuous scale shedding: fast slithers, coils, and scroll surges.
    const shedRate =
      constrict * 40 + Math.max(0, currentSpeed - 520) * 0.05 + energy * 70;
    shedAccum = Math.min(4, shedAccum + shedRate * dt);
    while (shedAccum >= 1) {
      shedAccum -= 1;
      spawnScaleAtTail();
    }

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const particle = particles[i];
      particle.life += dt;
      if (particle.life >= particle.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.rot += particle.spin * dt;
      if (particle.kind === 'venom') particle.vy += 520 * dt;
      if (particle.kind === 'scale') {
        const drag = 1 - dt * 1.6;
        particle.vx *= drag;
        particle.vy = particle.vy * drag + 26 * dt;
      }
    }

    updateSpine(dt);
  }

  function traceBodyPath() {
    ctx.beginPath();
    ctx.moveTo(sx[0] + snx[0] * widths[0], sy[0] + sny[0] * widths[0]);
    for (let i = 1; i < SEGMENTS; i += 1) {
      ctx.lineTo(sx[i] + snx[i] * widths[i], sy[i] + sny[i] * widths[i]);
    }
    for (let i = SEGMENTS - 1; i >= 0; i -= 1) {
      ctx.lineTo(sx[i] - snx[i] * widths[i], sy[i] - sny[i] * widths[i]);
    }
    ctx.closePath();
  }

  function drawBody() {
    ctx.save();
    ctx.globalAlpha = (palette.dark ? 0.6 : 0.34) + energy * 0.25;
    ctx.fillStyle = palette.body;
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = (11 + energy * 24) * dpr;
    traceBodyPath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    traceBodyPath();
    ctx.fillStyle = palette.body;
    ctx.fill();
    ctx.clip();

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Shaded flank + lit flank.
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = palette.bodyShade;
    ctx.lineWidth = 6.4;
    ctx.beginPath();
    for (let i = 0; i < SEGMENTS; i += 1) {
      const x = sx[i] + snx[i] * widths[i] * 0.95;
      const y = sy[i] + sny[i] * widths[i] * 0.95;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = palette.highlight;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    for (let i = 0; i < SEGMENTS; i += 1) {
      const x = sx[i] - snx[i] * widths[i] * 0.88;
      const y = sy[i] - sny[i] * widths[i] * 0.88;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Dorsal blotches, flashing amber when the scroll energy peaks.
    for (let i = 3; i < SEGMENTS - 2; i += 3) {
      const t = i / (SEGMENTS - 1);
      const organic = 0.62 + 0.38 * Math.abs(Math.sin(i * 1.7 + 0.6));
      const hl = 8.2 * organic * (1 - t * 0.28);
      const hw = widths[i] * 1.08;
      const angle = Math.atan2(sy[i - 1] - sy[i + 1], sx[i - 1] - sx[i + 1]);
      ctx.save();
      ctx.translate(sx[i], sy[i]);
      ctx.rotate(angle);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = palette.pattern;
      ctx.beginPath();
      ctx.moveTo(hl, 0);
      ctx.quadraticCurveTo(hl * 0.25, -hw, -hl * 0.5, -hw * 0.92);
      ctx.quadraticCurveTo(-hl, -hw * 0.35, -hl, 0);
      ctx.quadraticCurveTo(-hl, hw * 0.35, -hl * 0.5, hw * 0.92);
      ctx.quadraticCurveTo(hl * 0.25, hw, hl, 0);
      ctx.closePath();
      ctx.fill();
      if (energy > 0.02) {
        ctx.globalAlpha = Math.min(1, energy * 0.55);
        ctx.fillStyle = palette.patternHot;
        ctx.fill();
      }
      ctx.restore();
    }

    // Imbricated scale arcs.
    ctx.strokeStyle = palette.highlight;
    ctx.lineWidth = 0.8;
    for (let i = 2; i < SEGMENTS - 1; i += 1) {
      ctx.globalAlpha =
        0.08 + Math.max(0, Math.sin(phase * 1.2 - i * 0.42)) * (0.1 + energy * 0.2);
      const tx = -sny[i];
      const ty = snx[i];
      const w = widths[i];
      const ox = sx[i];
      const oy = sy[i];
      ctx.beginPath();
      ctx.moveTo(ox + snx[i] * w + tx * 2.2, oy + sny[i] * w + ty * 2.2);
      ctx.quadraticCurveTo(ox, oy, ox - snx[i] * w + tx * 2.2, oy - sny[i] * w + ty * 2.2);
      ctx.stroke();
    }

    // Dorsal sheen.
    ctx.globalAlpha = 0.3 + energy * 0.25;
    ctx.strokeStyle = palette.highlight;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    for (let i = 0; i < SEGMENTS; i += 1) {
      const x = sx[i] - snx[i] * widths[i] * 0.34;
      const y = sy[i] - sny[i] * widths[i] * 0.34;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    ctx.save();
    traceBodyPath();
    ctx.strokeStyle = palette.pattern;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function traceUpperHead() {
    ctx.beginPath();
    ctx.moveTo(-10, 1.8);
    ctx.quadraticCurveTo(-11.5, -5, -7, -8);
    ctx.quadraticCurveTo(3, -12.6, 13.5, -9);
    ctx.quadraticCurveTo(20, -6.2, 24, -1.6);
    ctx.quadraticCurveTo(25.4, 0, 24.2, 1.6);
    ctx.lineTo(22.5, 1.4);
    ctx.lineTo(2.5, 1.5);
    ctx.lineTo(-5, 2.2);
    ctx.closePath();
  }

  function traceLowerJaw() {
    ctx.beginPath();
    ctx.moveTo(-5, 2.2);
    ctx.lineTo(21.5, 2);
    ctx.quadraticCurveTo(18, 7.6, 10, 8.6);
    ctx.quadraticCurveTo(0, 9.4, -8.5, 7.6);
    ctx.quadraticCurveTo(-11, 4.6, -5, 2.2);
    ctx.closePath();
  }

  function drawHead() {
    const jaw = jawOpen;
    const jawAngle = jaw * 0.56;
    const breathe = 1 + Math.sin(time * (1.5 + energy * 5)) * (0.012 + energy * 0.026);
    const scale = 1.02 * breathe;

    ctx.save();
    ctx.translate(sx[0], sy[0]);
    ctx.rotate(head.angle);
    ctx.scale(scale, scale);

    // Forked tongue.
    if (tongueExtent > 0.02) {
      const len = 9 + tongueExtent * 21;
      const wobble = Math.sin(phase * 2.6) * 2.4 * tongueExtent;
      const forkX = 14 + len * 0.56;
      const forkY = wobble * 0.55;
      const prong = len * 0.44;
      ctx.save();
      ctx.strokeStyle = palette.tongue;
      ctx.lineWidth = 1.45;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(14, 0.8);
      ctx.quadraticCurveTo(14 + len * 0.3, wobble * 0.2, forkX, forkY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(forkX, forkY);
      ctx.quadraticCurveTo(
        forkX + prong * 0.45,
        forkY - 1.6 - tongueExtent * 1.6,
        forkX + prong,
        forkY - 4.6 * tongueExtent
      );
      ctx.moveTo(forkX, forkY);
      ctx.quadraticCurveTo(
        forkX + prong * 0.45,
        forkY + 1.6 + tongueExtent * 1.6,
        forkX + prong,
        forkY + 4.6 * tongueExtent
      );
      ctx.stroke();
      ctx.restore();
    }

    // Head glow.
    ctx.save();
    ctx.fillStyle = palette.body;
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = (10 + energy * 18) * dpr;
    traceUpperHead();
    ctx.fill();
    ctx.restore();

    // Lower jaw, hinged open during a strike.
    ctx.save();
    ctx.translate(-5, 2.2);
    ctx.rotate(jawAngle);
    ctx.translate(5, -2.2);
    traceLowerJaw();
    ctx.fillStyle = palette.body;
    ctx.fill();
    ctx.save();
    traceLowerJaw();
    ctx.clip();
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = palette.bodyShade;
    ctx.fillRect(-12, 4.8, 38, 8);
    ctx.restore();
    traceLowerJaw();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = palette.pattern;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Mouth interior + fangs while open.
    if (jaw > 0.03) {
      const hingeX = -5;
      const hingeY = 2.2;
      const cosJ = Math.cos(jawAngle);
      const sinJ = Math.sin(jawAngle);
      const rot = (px: number, py: number) => {
        const ddx = px - hingeX;
        const ddy = py - hingeY;
        return {
          x: hingeX + ddx * cosJ - ddy * sinJ,
          y: hingeY + ddx * sinJ + ddy * cosJ,
        };
      };
      const lip = rot(21.6, 2);
      const throatFront = rot(10, 2);

      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.mouth;
      ctx.beginPath();
      ctx.moveTo(hingeX, hingeY);
      ctx.lineTo(22.6, 1.2);
      ctx.lineTo(lip.x, lip.y);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 0.55;
      ctx.fillStyle = palette.pattern;
      ctx.beginPath();
      ctx.moveTo(hingeX, hingeY);
      ctx.lineTo(9, 1.6);
      ctx.lineTo(throatFront.x, throatFront.y);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.fang;
      const fangLen = 4.6 + jaw * 2.6;
      for (const fx of [19.2, 13.4]) {
        ctx.beginPath();
        ctx.moveTo(fx - 1.15, 1.4);
        ctx.lineTo(fx + 1.25, 1.4);
        ctx.quadraticCurveTo(fx + 0.75, 1.4 + fangLen * 0.7, fx + 0.1, 1.4 + fangLen);
        ctx.closePath();
        ctx.fill();
      }
      if (jaw > 0.55) {
        ctx.fillStyle = palette.venom;
        ctx.beginPath();
        ctx.arc(19.3, 1.4 + fangLen, 0.95, 0, TAU);
        ctx.arc(13.5, 1.4 + fangLen, 0.75, 0, TAU);
        ctx.fill();
      }
    }

    // Skull.
    traceUpperHead();
    ctx.fillStyle = palette.body;
    ctx.fill();

    ctx.save();
    traceUpperHead();
    ctx.clip();

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = palette.pattern;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 3.3;
    ctx.beginPath();
    ctx.moveTo(0.5, -10.6);
    ctx.lineTo(8.2, 0);
    ctx.lineTo(0.5, 10.6);
    ctx.moveTo(-7.4, -9.2);
    ctx.lineTo(-0.8, 0);
    ctx.lineTo(-7.4, 9.2);
    ctx.stroke();
    if (energy > 0.02) {
      ctx.globalAlpha = Math.min(1, energy * 0.6);
      ctx.strokeStyle = palette.patternHot;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    ctx.globalAlpha = 0.28;
    ctx.fillStyle = palette.highlight;
    ctx.beginPath();
    ctx.ellipse(9.5, -3.8, 9, 2.2, -0.12, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Brow ridges.
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = palette.pattern;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(1.6, side * 9.2);
      ctx.quadraticCurveTo(5.6, side * 11.3, 10.8, side * 8.6);
      ctx.stroke();
    }

    // Eyes.
    for (const side of [-1, 1]) {
      const ex = 5.6;
      const ey = side * 7.5;
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = palette.pattern;
      ctx.beginPath();
      ctx.arc(ex, ey, 3.55, 0, TAU);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.eye;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.65, 0, TAU);
      ctx.fill();

      const pupilRx = 0.72 + preyMix * 0.4 + energy * 0.28;
      ctx.fillStyle = palette.pupil;
      ctx.beginPath();
      ctx.ellipse(ex, ey, pupilRx, 2.05, 0, 0, TAU);
      ctx.fill();

      ctx.globalAlpha = 0.85;
      ctx.fillStyle = palette.highlight;
      ctx.beginPath();
      ctx.arc(ex - 0.85, ey - 0.9 * side, 0.62, 0, TAU);
      ctx.fill();

      if (blinkCover > 0.02) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(ex, ey, 2.65, 0, TAU);
        ctx.clip();
        ctx.globalAlpha = 1;
        ctx.fillStyle = palette.body;
        ctx.fillRect(ex - 3, ey - 3, 5.8 * blinkCover, 6);
        ctx.restore();
      }
    }

    // Nostrils.
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = palette.pattern;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(20.6, side * 2.2, 0.7, 0, TAU);
      ctx.fill();
    }

    // Outline.
    traceUpperHead();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = palette.pattern;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles(front: boolean) {
    for (const particle of particles) {
      const isFront = particle.kind !== 'scale';
      if (isFront !== front) continue;
      const k = particle.life / particle.maxLife;
      const fade = 1 - k;

      if (particle.kind === 'scale') {
        ctx.save();
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rot);
        ctx.globalAlpha = fade * 0.85;
        ctx.fillStyle = palette[particle.tone];
        ctx.beginPath();
        ctx.moveTo(particle.size, 0);
        ctx.quadraticCurveTo(0, -particle.size * 0.9, -particle.size, 0);
        ctx.quadraticCurveTo(0, particle.size * 0.9, particle.size, 0);
        ctx.fill();
        ctx.restore();
      } else if (particle.kind === 'ring') {
        ctx.save();
        ctx.globalAlpha = fade * 0.55;
        ctx.strokeStyle = palette.venom;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size + k * 30, 0, TAU);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = fade * 0.92;
        ctx.fillStyle = palette[particle.tone];
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * (1 - k * 0.5), 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Grip ring while coiling around the press point.
    if (coiling) {
      ctx.save();
      const pulse = (Math.sin(time * 9) + 1) * 0.5;
      ctx.globalAlpha = 0.28 + pulse * 0.22;
      ctx.strokeStyle = palette.glow;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(pointer.downX, pointer.downY, 7 + pulse * 4.5, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    drawParticles(false);
    drawBody();
    drawHead();
    drawParticles(true);
  }

  let raf = 0;
  let last = performance.now();

  function frame(now: number) {
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    update(dt, now);
    draw();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', endPress);
      window.removeEventListener('pointercancel', endPress);
      window.removeEventListener('blur', endPress);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mouseout', onMouseOut);
      document.removeEventListener('scroll', onScroll, { capture: true });
      themeObserver.disconnect();
    },
  };
}
