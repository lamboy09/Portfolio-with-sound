/*
 * Particle scenes, star-field targets and the fallback line illustrations.
 * Everything here is procedural — no image is needed for the intro scenes.
 */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rng) {
  // Box–Muller
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

/* Palette used by particle targets. Values are display-referred (0..1). */
const C = {
  white: [0.93, 0.94, 0.96],
  warm: [1.0, 0.93, 0.86],
  blue: [0.52, 0.67, 1.0],
  deep: [0.36, 0.5, 1.0],
  paleBlue: [0.78, 0.85, 1.0]
};

function makeTargetBuffers(N) {
  return {
    pos: new Float32Array(N * 3),
    col: new Float32Array(N * 3),
    size: new Float32Array(N),
    alpha: new Float32Array(N)
  };
}

function setPoint(b, i, x, y, z, color, size, alpha) {
  const i3 = i * 3;
  b.pos[i3] = x;
  b.pos[i3 + 1] = y;
  b.pos[i3 + 2] = z;
  b.col[i3] = color[0];
  b.col[i3 + 1] = color[1];
  b.col[i3 + 2] = color[2];
  b.size[i] = size;
  b.alpha[i] = alpha;
}

function mixColor(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/* --------------------------------------------------------------------------
   Opening galaxy (the gate)
   -------------------------------------------------------------------------- */

export function buildGalaxyTarget(N, rng) {
  const b = makeTargetBuffers(N);
  const tilt = 0.32;
  for (let i = 0; i < N; i++) {
    const isHalo = rng() < 0.24;
    let x, y, z, color, size, alpha;
    if (isHalo) {
      const r = Math.pow(rng(), 0.62) * 3.5 + 0.35;
      const theta = rng() * Math.PI * 2;
      const ty = gauss(rng) * 0.55;
      x = Math.cos(theta) * r;
      y = Math.sin(theta) * r * 0.62 + ty * 0.3;
      z = ty * 1.1 - 1.4;
      const t = rng();
      color = mixColor(C.paleBlue, C.white, 0.35 + t * 0.55);
      size = 0.85 + rng() * 1.15;
      alpha = 0.22 + rng() * 0.5;
    } else {
      const arms = 3;
      const arm = i % arms;
      const t = Math.pow(rng(), 0.72);
      const r = 0.12 + t * 2.65;
      const theta = arm * ((Math.PI * 2) / arms) + r * 1.95 + gauss(rng) * (0.24 + 0.15 * (1 - t));
      x = Math.cos(theta) * r * 1.34;
      y = Math.sin(theta) * r * 0.82;
      z = gauss(rng) * 0.2 * (1.1 - t * 0.6);
      // tilt the disc slightly
      const yy = y * Math.cos(tilt) - z * Math.sin(tilt);
      const zz = y * Math.sin(tilt) + z * Math.cos(tilt);
      y = yy;
      z = zz;
      const core = Math.exp(-r * r * 2.1);
      color = mixColor(mixColor(C.white, C.paleBlue, 0.2 + rng() * 0.25), C.warm, core * 0.55);
      size = 0.95 + rng() * 1.5 + core * 1.3;
      alpha = clamp(0.34 + core * 0.5 + rng() * 0.3, 0.3, 1);
    }
    setPoint(b, i, x, y, z, color, size, alpha);
  }
  return b;
}

/* --------------------------------------------------------------------------
   Three project sparks
   -------------------------------------------------------------------------- */

export function buildSparkFieldTarget(N, rng, scale = 1) {
  const b = makeTargetBuffers(N);
  // Three separate little galaxies, one for each project.
  const centers = [
    { x: -2.2, y: 1.2, z: 0.15, color: C.warm, rot: 0.45, dir: 1 },
    { x: 2.2, y: 1.2, z: -0.1, color: C.blue, rot: -0.4, dir: -1 },
    { x: 0.0, y: -1.55, z: 0.05, color: C.white, rot: 0.15, dir: 1 }
  ];
  for (let i = 0; i < N; i++) {
    let x, y, z, color, size, alpha;
    const dust = i > N * 0.9;
    if (dust) {
      const r = 1.8 + rng() * 3.4;
      const th = rng() * Math.PI * 2;
      x = Math.cos(th) * r * 1.25;
      y = Math.sin(th) * r * 0.6;
      z = -0.7 + gauss(rng) * 0.9;
      color = mixColor(C.white, C.paleBlue, rng());
      size = 0.8 + rng() * 1.15;
      alpha = 0.24 + rng() * 0.42;
    } else {
      const c = centers[i % 3];
      const arm = i % 3;
      const r = 0.035 + Math.pow(rng(), 0.52) * 0.95;
      const th = arm * ((Math.PI * 2) / 3) + r * 3.1 * c.dir + gauss(rng) * (0.12 + 0.16 * r) + c.rot;
      const ex = Math.cos(th) * r * 1.16;
      const ey = Math.sin(th) * r * 0.78;
      x = c.x + ex * Math.cos(c.rot) - ey * Math.sin(c.rot);
      y = c.y + ex * Math.sin(c.rot) + ey * Math.cos(c.rot) - 0.2;
      z = c.z + gauss(rng) * 0.2;
      const core = Math.exp(-r * r * 5.2);
      color = mixColor(c.color, C.white, 0.3 + core * 0.66);
      size = 1.05 + rng() * 1.35 + core * 1.45;
      alpha = clamp(0.42 + core * 0.55 + rng() * 0.22, 0.34, 1);
    }
    setPoint(b, i, x * scale, y * scale, z * Math.min(1, scale + 0.12), color, size * (scale < 0.85 ? 1.16 : 1), alpha);
  }
  return b;
}

/* --------------------------------------------------------------------------
   Canvas helpers
   -------------------------------------------------------------------------- */

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function capsule(ctx, x1, y1, x2, y2, width) {
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  line(ctx, x1, y1, x2, y2);
}

/* --------------------------------------------------------------------------
   Scene 1: to-do list
   -------------------------------------------------------------------------- */

function drawTodo(ctx, W, H) {
  const cx = W / 2;
  const cy = H / 2;
  ctx.save();
  ctx.translate(cx, cy);

  // Card
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(244,245,247,0.92)';
  ctx.lineWidth = 8;
  rr(ctx, -232, -186, 464, 372, 38);
  ctx.stroke();
  ctx.fillStyle = 'rgba(244,245,247,0.045)';
  ctx.fill();

  // Top header: small dot + title bars + progress pill
  ctx.fillStyle = 'rgba(107,140,255,0.95)';
  circle(ctx, -168, -125, 13);
  ctx.fill();
  ctx.fillStyle = 'rgba(244,245,247,0.78)';
  rr(ctx, -138, -134, 126, 16, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(244,245,247,0.36)';
  rr(ctx, 92, -130, 64, 10, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244,245,247,0.32)';
  ctx.lineWidth = 4;
  rr(ctx, 158, -134, 38, 18, 9);
  ctx.stroke();
  ctx.fillStyle = 'rgba(107,140,255,0.95)';
  circle(ctx, 176, -125, 5.5);
  ctx.fill();

  // Divider
  ctx.strokeStyle = 'rgba(244,245,247,0.18)';
  ctx.lineWidth = 4;
  line(ctx, -170, -82, 170, -82);

  // Tasks
  const rows = [
    { y: -30, checked: true, w: 168 },
    { y: 44, checked: true, w: 128 },
    { y: 118, checked: false, w: 184 }
  ];
  rows.forEach((row, i) => {
    if (row.checked) {
      ctx.strokeStyle = 'rgba(107,140,255,0.98)';
      ctx.lineWidth = 8;
      circle(ctx, -166, row.y, 23);
      ctx.stroke();
      ctx.fillStyle = 'rgba(107,140,255,0.16)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-177, row.y + 1);
      ctx.lineTo(-168, row.y + 10);
      ctx.lineTo(-152, row.y - 9);
      ctx.stroke();
      ctx.fillStyle = 'rgba(244,245,247,0.94)';
      rr(ctx, -120, row.y - 8, row.w, 16, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(244,245,247,0.42)';
      rr(ctx, -120, row.y + 17, row.w * 0.45, 8, 4);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(244,245,247,0.92)';
      ctx.lineWidth = 9;
      circle(ctx, -166, row.y, 23);
      ctx.stroke();
      ctx.fillStyle = 'rgba(244,245,247,0.96)';
      rr(ctx, -120, row.y - 8, row.w, 16, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(244,245,247,0.44)';
      rr(ctx, -120, row.y + 17, row.w * 0.62, 8, 4);
      ctx.fill();
    }
    // tiny + handle at right
    ctx.fillStyle = 'rgba(244,245,247,0.28)';
    for (let k = 0; k < 3; k++) {
      circle(ctx, 170, row.y - 9 + k * 9, 2.7);
      ctx.fill();
    }
  });

  ctx.restore();
}

/* --------------------------------------------------------------------------
   Scene 2: event photo collage
   -------------------------------------------------------------------------- */

function drawPhoto(ctx, x, y, w, h, rot, accentSun, style = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Polaroid frame
  ctx.fillStyle = 'rgba(244,245,247,0.05)';
  ctx.strokeStyle = 'rgba(244,245,247,0.9)';
  ctx.lineWidth = 7;
  rr(ctx, -w / 2, -h / 2, w, h, 12);
  ctx.fill();
  ctx.stroke();

  // Photo window
  const px = -w / 2 + 18;
  const py = -h / 2 + 18;
  const pw = w - 36;
  const ph = h - 72;
  ctx.save();
  rr(ctx, px, py, pw, ph, 5);
  ctx.clip();
  ctx.fillStyle = 'rgba(244,245,247,0.035)';
  ctx.fillRect(px, py, pw, ph);
  // sun
  ctx.fillStyle = accentSun ? 'rgba(107,140,255,0.96)' : 'rgba(244,245,247,0.82)';
  circle(ctx, px + pw * 0.68, py + ph * 0.3, Math.min(pw, ph) * 0.115);
  ctx.fill();
  // mountains
  ctx.strokeStyle = accentSun ? 'rgba(244,245,247,0.82)' : 'rgba(201,213,255,0.75)';
  ctx.lineWidth = 5.5;
  if (style % 2 === 0) {
    ctx.beginPath();
    ctx.moveTo(px - 4, py + ph * 0.86);
    ctx.lineTo(px + pw * 0.3, py + ph * 0.48);
    ctx.lineTo(px + pw * 0.56, py + ph * 0.72);
    ctx.lineTo(px + pw * 0.78, py + ph * 0.55);
    ctx.lineTo(px + pw + 4, py + ph * 0.86);
    ctx.stroke();
  } else {
    // little crowd / confetti for an event
    const dots = [
      [0.22, 0.46, 8],
      [0.4, 0.58, 6.5],
      [0.6, 0.46, 7],
      [0.76, 0.62, 6],
      [0.3, 0.76, 5.5],
      [0.5, 0.8, 6],
      [0.7, 0.78, 5]
    ];
    ctx.fillStyle = 'rgba(244,245,247,0.78)';
    dots.forEach(([dx, dy, r], i) => {
      circle(ctx, px + pw * dx, py + ph * dy, r);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.strokeStyle = 'rgba(107,140,255,0.86)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(px + pw * dx, py + ph * (dy - 0.1), r + 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    ctx.strokeStyle = 'rgba(244,245,247,0.55)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(px + pw * 0.18, py + ph * 0.58);
    ctx.quadraticCurveTo(px + pw * 0.5, py + ph * 0.5, px + pw * 0.82, py + ph * 0.62);
    ctx.stroke();
  }
  ctx.restore();

  // caption bar on the polaroid bottom
  ctx.fillStyle = 'rgba(244,245,247,0.48)';
  rr(ctx, -w / 2 + 24, h / 2 - 36, w * 0.52, 9, 4.5);
  ctx.fill();
  if (style % 2 === 1) {
    ctx.fillStyle = 'rgba(107,140,255,0.85)';
    circle(ctx, w / 2 - 30, h / 2 - 31, 5);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(244,245,247,0.22)';
    circle(ctx, w / 2 - 30, h / 2 - 31, 4.5);
    ctx.fill();
  }
  ctx.restore();
}

function drawCollage(ctx, W, H) {
  ctx.save();
  ctx.translate(W / 2, H / 2);

  // connecting dotted swirl in the background
  ctx.fillStyle = 'rgba(201,213,255,0.42)';
  for (let i = 0; i < 26; i++) {
    const a = i * 0.42;
    const r = 235 + i * 2.4;
    circle(ctx, Math.cos(a) * r * 1.12, Math.sin(a) * r * 0.62, 3.2);
    ctx.fill();
  }

  drawPhoto(ctx, -172, 6, 190, 232, -0.16, false, 0);
  drawPhoto(ctx, 10, -36, 206, 250, 0.035, true, 1);
  drawPhoto(ctx, 182, 18, 184, 224, 0.17, false, 0);

  // sparkle marks
  ctx.strokeStyle = 'rgba(244,245,247,0.7)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const spark = (sx, sy, s) => {
    line(ctx, sx - s, sy, sx + s, sy);
    line(ctx, sx, sy - s, sx, sy + s);
  };
  spark(-38, -188, 10);
  spark(234, -112, 8);
  spark(-254, -114, 7);

  ctx.restore();
}

/* --------------------------------------------------------------------------
   Scene 3: hand games
   -------------------------------------------------------------------------- */

function drawHands(ctx, W, H) {
  ctx.save();
  ctx.translate(W / 2, H / 2);

  // Soft halo arc behind the hand
  ctx.strokeStyle = 'rgba(201,213,255,0.24)';
  ctx.lineWidth = 4;
  ctx.setLineDash([3, 18]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(0, -22, 236, 206, -0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Filled, stippled hand silhouette (built from capsules + palm)
  ctx.fillStyle = 'rgba(244,245,247,0.9)';
  ctx.strokeStyle = 'rgba(244,245,247,0.9)';
  const hand = () => {
    // palm
    rr(ctx, -82, -22, 172, 186, 68);
    ctx.fill();
    // fingers
    capsule(ctx, -52, -8, -52, -152, 38);
    capsule(ctx, -9, -14, -9, -196, 40);
    capsule(ctx, 34, -8, 34, -160, 38);
    capsule(ctx, 74, 0, 74, -92, 34);
    // thumb
    capsule(ctx, -62, 84, -144, -4, 44);
  };
  hand();

  // carve the gaps between fingers / palm lines so the hand reads clearly
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  line(ctx, -31, 4, -31, -34);
  line(ctx, 12, 0, 12, -42);
  line(ctx, 55, 8, 55, -26);
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-58, 70);
  ctx.quadraticCurveTo(-20, 56, 16, 74);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-54, 108);
  ctx.quadraticCurveTo(-8, 92, 46, 112);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-52, 42);
  ctx.quadraticCurveTo(-24, 28, 2, 42);
  ctx.stroke();
  // small wrist gap
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-82, 138);
  ctx.quadraticCurveTo(-2, 160, 90, 134);
  ctx.stroke();

  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Three small game badges beneath the hand
  const badges = [
    { x: -164, y: 172, kind: 'cricket' },
    { x: 0, y: 200, kind: 'rps' },
    { x: 164, y: 172, kind: 'chopsticks' }
  ];
  const badgeColor = (k) => (k === 'rps' ? 'rgba(107,140,255,0.96)' : 'rgba(244,245,247,0.86)');
  ctx.strokeStyle = 'rgba(201,213,255,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-196, 118);
  ctx.quadraticCurveTo(-210, 166, -128, 172);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(196, 118);
  ctx.quadraticCurveTo(210, 166, 128, 172);
  ctx.stroke();

  badges.forEach(({ x, y, kind }) => {
    ctx.strokeStyle = badgeColor(kind);
    ctx.fillStyle = badgeColor(kind);
    ctx.lineWidth = 6.5;
    circle(ctx, x, y, 36);
    ctx.stroke();
    if (kind === 'cricket') {
      // bat + ball
      ctx.save();
      ctx.translate(x - 5, y);
      ctx.rotate(-0.62);
      rr(ctx, -5, -21, 10, 30, 4);
      ctx.fill();
      ctx.lineWidth = 5;
      line(ctx, 0, 9, 0, 21);
      ctx.restore();
      circle(ctx, x + 15, y + 11, 6.5);
      ctx.fill();
    } else if (kind === 'rps') {
      // three little marks: rock (dot), scissors (V), paper (lines)
      circle(ctx, x - 13, y, 6);
      ctx.fill();
      ctx.lineWidth = 5.5;
      line(ctx, x - 1, y + 10, x + 4, y - 5);
      line(ctx, x + 9, y - 5, x + 14, y + 10);
      ctx.lineWidth = 4.5;
      line(ctx, x + 15, y - 11, x + 24, y - 11);
      line(ctx, x + 15, y - 3, x + 24, y - 3);
      line(ctx, x + 15, y + 5, x + 22, y + 5);
    } else {
      // two fingers / chopstick dots
      ctx.lineWidth = 6.5;
      line(ctx, x - 11, y + 12, x - 11, y - 14);
      line(ctx, x + 6, y + 12, x + 6, y - 20);
      ctx.fillStyle = 'rgba(107,140,255,0.96)';
      circle(ctx, x + 19, y + 12, 5.5);
      ctx.fill();
    }
  });

  ctx.restore();
}

/* --------------------------------------------------------------------------
   Canvas drawing -> particle target
   -------------------------------------------------------------------------- */

const PAINTERS = {
  todo: drawTodo,
  collage: drawCollage,
  hands: drawHands
};

export function buildCanvasTarget(kind, N, rng, opts = {}) {
  const CW = 1200;
  const CH = 720;
  const canvas = document.createElement('canvas');
  canvas.width = CW;
  canvas.height = CH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, CW, CH);
  const painter = PAINTERS[kind];
  if (!painter) throw new Error('Unknown particle scene: ' + kind);
  painter(ctx, CW, CH);

  const data = ctx.getImageData(0, 0, CW, CH).data;
  const candidates = [];
  let total = 0;
  for (let y = 0; y < CH; y += 2) {
    for (let x = 0; x < CW; x += 2) {
      const i = (y * CW + x) * 4;
      const a = data[i + 3];
      if (a > 14) {
        const w = a / 255;
        total += w;
        candidates.push({ x, y, r: data[i] / 255, g: data[i + 1] / 255, b: data[i + 2] / 255, w });
      }
    }
  }
  const cum = new Float32Array(candidates.length);
  let acc = 0;
  for (let i = 0; i < candidates.length; i++) {
    acc += candidates[i].w;
    cum[i] = acc;
  }
  const pickWeighted = () => {
    const r = rng() * acc;
    let lo = 0;
    let hi = candidates.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    return candidates[lo];
  };

  const b = makeTargetBuffers(N);
  const ambientFrac = { todo: 0.22, collage: 0.22, hands: 0.38 }[kind] ?? 0.28;
  const ambient = Math.round(N * (opts.ambient ?? ambientFrac));
  const sceneCount = N - ambient;
  const worldW = opts.worldW ?? 8.7;
  const worldH = opts.worldH ?? 5.22;
  const ox = opts.offsetX ?? 0;
  const oy = opts.offsetY ?? 0;

  for (let i = 0; i < sceneCount; i++) {
    const c = pickWeighted();
    const jx = c.x + (rng() - 0.5) * 2.1;
    const jy = c.y + (rng() - 0.5) * 2.1;
    const x = (jx / CW - 0.5) * worldW + ox;
    const y = (0.5 - jy / CH) * worldH + oy;
    const z = (rng() - 0.5) * 0.26;
    const blueish = c.b > c.r * 1.25 && c.b > 0.78;
    const bright = (blueish ? 1.24 : 0.9) + rng() * 0.2;
    const col = [Math.min(1, c.r * bright), Math.min(1, c.g * bright), Math.min(1, c.b * bright)];
    const size = 1.18 + rng() * 1.2 + (c.w > 0.7 ? 0.55 : 0);
    setPoint(b, i, x, y, z, col, size, clamp(0.72 + rng() * 0.28, 0.55, 1));
  }

  // The spare particles float around the scene like dust in orbit.
  for (let i = sceneCount; i < N; i++) {
    const r = (0.48 + Math.pow(rng(), 0.65) * 0.5) * worldW * 0.62;
    const th = rng() * Math.PI * 2;
    const x = Math.cos(th) * r + ox;
    const y = Math.sin(th) * r * 0.62 + oy - worldH * 0.03;
    const z = -0.5 - rng() * 1.6;
    const tint = rng();
    const col = tint < 0.16 ? mixColor(C.blue, C.white, rng() * 0.45) : mixColor(C.white, C.paleBlue, rng() * 0.45);
    const size = 0.7 + rng() * 1.2;
    const alpha = 0.18 + rng() * 0.42;
    setPoint(b, i, x, y, z, col, size, alpha);
  }
  return b;
}

/* --------------------------------------------------------------------------
   Portrait photo -> particle target
   -------------------------------------------------------------------------- */

export function buildPortraitTarget(image, N, rng, opts = {}) {
  const PW = 560;
  const PH = Math.max(1, Math.round((image.height / image.width) * PW));
  const canvas = document.createElement('canvas');
  canvas.width = PW;
  canvas.height = PH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, PW, PH);
  ctx.drawImage(image, 0, 0, PW, PH);
  const { data } = ctx.getImageData(0, 0, PW, PH);

  const lum = new Float32Array(PW * PH);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    lum[p] = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
  }
  const alphaAt = (p) => data[p * 4 + 3] / 255;
  const edgeAt = (x, y) => {
    if (x < 1 || y < 1 || x >= PW - 1 || y >= PH - 1) return 0;
    const i = y * PW + x;
    const gx = -lum[i - PW - 1] - 2 * lum[i - 1] - lum[i + PW - 1] + lum[i - PW + 1] + 2 * lum[i + 1] + lum[i + PW + 1];
    const gy = -lum[i - PW - 1] - 2 * lum[i - PW] - lum[i - PW + 1] + lum[i + PW - 1] + 2 * lum[i + PW] + lum[i + PW + 1];
    return clamp(Math.sqrt(gx * gx + gy * gy) * 0.85, 0, 1);
  };
  const weightAt = (x, y) => {
    const p = y * PW + x;
    const a = alphaAt(p);
    if (a < 0.2) return 0;
    const l = lum[p];
    const e = edgeAt(x, y);
    return a * a * (0.035 + 0.8 * Math.pow(l, 1.15) + 2.3 * e);
  };

  const worldH = opts.worldH ?? 4.9;
  const aspect = PW / PH;
  const worldW = worldH * aspect;
  const ox = opts.offsetX ?? 0;
  const oy = opts.offsetY ?? 0;
  const b = makeTargetBuffers(N);

  const maxW = 1.45;
  let i = 0;
  let tries = 0;
  while (i < N && tries < N * 160) {
    tries++;
    const x = 1 + Math.floor(rng() * (PW - 2));
    const y = 1 + Math.floor(rng() * (PH - 2));
    const w = weightAt(x, y);
    if (w <= 0.01) continue;
    if (rng() * maxW > w) continue;
    // density is deliberately weighted by brightness and edges; jitter duplicates
    const jx = x + (rng() - 0.5) * 0.9;
    const jy = y + (rng() - 0.5) * 0.9;
    const wx = (jx / PW - 0.5) * worldW + ox;
    const wy = (0.5 - jy / PH) * worldH + oy;
    const l = lum[y * PW + x];
    const e = edgeAt(x, y);
    const t = Math.pow(l, 0.72);
    const col = [
      0.58 + 0.38 * t + e * 0.05,
      0.61 + 0.36 * t + e * 0.04,
      0.70 + 0.28 * t
    ];
    // white shirt / skin catch a touch of warmth
    if (l > 0.62) {
      col[0] = Math.min(1, col[0] + 0.025);
      col[2] = Math.max(0, col[2] - 0.02);
    }
    const size = 1.15 + rng() * 1.2 + e * 1.15 + t * 0.45;
    const al = clamp(0.42 + t * 0.4 + e * 0.55 + rng() * 0.15, 0.32, 1);
    setPoint(b, i, wx, wy, (rng() - 0.5) * 0.42 + e * 0.3, col, size, al);
    i++;
  }
  // Fallback for any stragglers (transparent cutout had fewer valid pixels)
  for (; i < N; i++) {
    const x = 1 + Math.floor(rng() * (PW - 2));
    const y = 1 + Math.floor(rng() * (PH - 2));
    const wx = (x / PW - 0.5) * worldW + ox;
    const wy = (0.5 - y / PH) * worldH + oy;
    setPoint(b, i, wx, wy, -1.2 - rng() * 1.6, C.paleBlue, 1 + rng(), 0.25);
  }
  return b;
}

/* --------------------------------------------------------------------------
   Line-art illustrations for project panels (until real photos are added)
   -------------------------------------------------------------------------- */

export function projectArt(kind) {
  const base = 'fill="none" stroke="#f4f4f5" stroke-opacity=".82" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  const accent = 'fill="none" stroke="#6b8cff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  if (kind === 'todo') {
    return `<svg viewBox="0 0 420 250" role="img" aria-label="To-do list line illustration">
      <g transform="translate(210 125)">
        <rect x="-98" y="-98" width="196" height="196" rx="22" ${base} fill="rgba(255,255,255,.018)"/>
        <circle cx="-64" cy="-60" r="7" fill="#6b8cff"/>
        <rect x="-46" y="-66" width="58" height="9" rx="4.5" fill="#f4f4f5" fill-opacity=".7"/>
        <rect x="50" y="-64" width="28" height="6" rx="3" fill="#f4f4f5" fill-opacity=".28"/>
        <line x1="-68" y1="-34" x2="68" y2="-34" stroke="#f4f4f5" stroke-opacity=".16" stroke-width="1.2"/>
        <g ${accent}>
          <circle cx="-64" cy="-8" r="12"/>
          <path d="M-70 -8l4 5 9 -10"/>
          <circle cx="-64" cy="38" r="12"/>
          <path d="M-70 38l4 5 9 -10"/>
        </g>
        <g fill="#f4f4f5" fill-opacity=".48">
          <rect x="-40" y="-14" width="82" height="9" rx="4.5"/>
          <rect x="-40" y="32" width="62" height="9" rx="4.5"/>
          <rect x="-40" y="78" width="94" height="9" rx="4.5"/>
        </g>
        <g fill="#f4f4f5" fill-opacity=".2">
          <rect x="-40" y="4" width="38" height="5" rx="2.5"/>
          <rect x="-40" y="50" width="48" height="5" rx="2.5"/>
          <rect x="-40" y="96" width="34" height="5" rx="2.5"/>
        </g>
        <g ${base} stroke-width="1.5">
          <circle cx="-64" cy="84" r="12"/>
        </g>
        <path d="M-30 -64c2 3.3 5.8 4.2 8.5 4.2" ${accent} stroke-width="1.4" opacity=".7"/>
      </g>
    </svg>`;
  }
  if (kind === 'collage') {
    return `<svg viewBox="0 0 420 250" role="img" aria-label="Event photo collage line illustration">
      <g transform="translate(210 125)">
        <g transform="translate(-68 6) rotate(-10)">
          <rect x="-46" y="-58" width="92" height="112" rx="7" ${base} fill="rgba(255,255,255,.02)"/>
          <rect x="-35" y="-47" width="70" height="66" rx="2" ${base} stroke-opacity=".55"/>
          <circle cx="10" cy="-24" r="7" fill="#f4f4f5" fill-opacity=".75"/>
          <path d="M-35 8l22 -22 17 17 12 -11 19 16" ${base} stroke-opacity=".65"/>
          <line x1="-30" y1="36" x2="8" y2="36" stroke="#f4f4f5" stroke-opacity=".34" stroke-width="4" stroke-linecap="round"/>
        </g>
        <g transform="translate(12 -6) rotate(3)">
          <rect x="-52" y="-64" width="104" height="126" rx="8" ${base} fill="rgba(255,255,255,.035)"/>
          <rect x="-39" y="-51" width="78" height="74" rx="2" ${accent} stroke-opacity=".7"/>
          <circle cx="12" cy="-24" r="9" fill="#6b8cff"/>
          <path d="M-39 14l25 -25 19 19 15 -14 19 20" ${base} stroke-opacity=".7"/>
          <line x1="-32" y1="42" x2="2" y2="42" stroke="#f4f4f5" stroke-opacity=".42" stroke-width="4.5" stroke-linecap="round"/>
          <circle cx="38" cy="42" r="3.5" fill="#6b8cff"/>
        </g>
        <g transform="translate(88 10) rotate(11)">
          <rect x="-42" y="-54" width="84" height="104" rx="7" ${base} fill="rgba(255,255,255,.02)"/>
          <rect x="-32" y="-44" width="64" height="60" rx="2" ${base} stroke-opacity=".55"/>
          <circle cx="10" cy="-23" r="6" fill="#f4f4f5" fill-opacity=".75"/>
          <g fill="#f4f4f5" fill-opacity=".65">
            <circle cx="-15" cy="-2" r="4.5"/><circle cx="0" cy="5" r="4"/><circle cx="15" cy="-3" r="4"/>
          </g>
          <path d="M-24 12c15 -7 31 -7 48 0" ${base} stroke-opacity=".5"/>
          <line x1="-26" y1="33" x2="5" y2="33" stroke="#f4f4f5" stroke-opacity=".34" stroke-width="4" stroke-linecap="round"/>
        </g>
        <g stroke="#f4f4f5" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round">
          <path d="M-6 -102v12M-12 -96h12"/>
          <path d="M140 -76v9M135.5 -71.5h9"/>
          <path d="M-132 -70v8M-136 -66h8"/>
        </g>
        <g fill="#c9d5ff" fill-opacity=".55">
          <circle cx="138" cy="84" r="1.6"/><circle cx="156" cy="96" r="1.1"/><circle cx="-142" cy="72" r="1.4"/><circle cx="-124" cy="92" r="1"/>
        </g>
      </g>
    </svg>`;
  }
  if (kind === 'subs') {
    return `<svg viewBox="0 0 420 250" role="img" aria-label="Subscription manager line illustration">
      <g transform="translate(210 125)">
        <rect x="-122" y="-88" width="244" height="176" rx="18" ${base} fill="rgba(255,255,255,.02)"/>
        <circle cx="-101" cy="-66" r="5" fill="#6b8cff"/>
        <rect x="-88" y="-71" width="64" height="9" rx="4.5" fill="#f4f4f5" fill-opacity=".62"/>
        <rect x="66" y="-70" width="38" height="8" rx="4" ${accent} stroke-opacity=".7"/>
        <line x1="-122" y1="-46" x2="122" y2="-46" stroke="#f4f4f5" stroke-opacity=".18" stroke-width="1.3"/>
        <g ${accent} fill="rgba(107,140,255,.08)">
          <rect x="-96" y="-26" width="52" height="30" rx="8"/>
          <rect x="64" y="-6" width="46" height="30" rx="8" stroke-opacity=".5"/>
        </g>
        <g fill="#f4f4f5" fill-opacity=".7">
          <circle cx="-84" cy="12" r="3.5"/><circle cx="-28" cy="12" r="3.5"/>
          <circle cx="30" cy="-18" r="3.5"/>
        </g>
        <g fill="#f4f4f5" fill-opacity=".32">
          <circle cx="30" cy="12" r="3.5"/><circle cx="-84" cy="-18" r="3.5"/><circle cx="-56" cy="-18" r="3.5"/><circle cx="-28" cy="-18" r="3.5"/><circle cx="0" cy="-18" r="3.5"/>
        </g>
        <g transform="translate(0 54)">
          <rect x="-100" y="-20" width="64" height="36" rx="9" ${base} fill="rgba(255,255,255,.025)"/>
          <rect x="-36" y="-20" width="64" height="36" rx="9" ${base} fill="rgba(255,255,255,.025)"/>
          <rect x="28" y="-20" width="64" height="36" rx="9" ${accent} fill="rgba(107,140,255,.08)"/>
          <rect x="-86" y="-7" width="30" height="6" rx="3" fill="#f4f4f5" fill-opacity=".5"/>
          <rect x="-22" y="-7" width="30" height="6" rx="3" fill="#f4f4f5" fill-opacity=".5"/>
          <rect x="42" y="-7" width="30" height="6" rx="3" fill="#f4f4f5" fill-opacity=".78"/>
          <rect x="-86" y="4" width="20" height="4" rx="2" fill="#f4f4f5" fill-opacity=".26"/>
          <rect x="-22" y="4" width="20" height="4" rx="2" fill="#f4f4f5" fill-opacity=".26"/>
          <rect x="42" y="4" width="22" height="4" rx="2" fill="#6b8cff" fill-opacity=".85"/>
        </g>
        <g stroke="#f4f4f5" stroke-opacity=".45" stroke-width="1.4" stroke-linecap="round">
          <path d="M-140 -98v10M-145 -93h10"/>
          <path d="M134 -92v8M130 -88h8"/>
        </g>
        <g fill="#c9d5ff" fill-opacity=".55">
          <circle cx="-138" cy="86" r="1.6"/><circle cx="136" cy="78" r="1.4"/><circle cx="150" cy="96" r="1.1"/><circle cx="-120" cy="102" r="1.1"/>
        </g>
      </g>
    </svg>`;
  }
  if (kind === 'air') {
    return `<svg viewBox="0 0 420 250" role="img" aria-label="Air Canvas line illustration">
      <g transform="translate(210 125)">
        <rect x="-128" y="-86" width="256" height="172" rx="20" ${base} fill="rgba(255,255,255,.02)"/>
        <g fill="#f4f4f5" fill-opacity=".28">
          <circle cx="-100" cy="-64" r="4"/><circle cx="-84" cy="-64" r="4"/><circle cx="-68" cy="-64" r="4"/>
        </g>
        <rect x="80" y="-71" width="34" height="12" rx="6" ${accent} stroke-opacity=".75"/>
        <path d="M-98 36c22 -52 46 -68 72 -34s42 46 72 8 38 -58 68 -32" fill="none" stroke="#6b8cff" stroke-opacity=".24" stroke-width="18" stroke-linecap="round"/>
        <path d="M-98 36c22 -52 46 -68 72 -34s42 46 72 8 38 -58 68 -32" ${accent} stroke-width="4"/>
        <path d="M-94 -22c18 -20 38 -26 56 -8" ${base} stroke-opacity=".55" stroke-width="3"/>
        <g transform="translate(88 -22)">
          <circle r="22" ${base} stroke-opacity=".4" stroke-dasharray="3 7"/>
          <circle r="6" fill="#6b8cff"/>
          <path d="M0 -34v8M0 26v8M-34 0h8M26 0h8" ${base} stroke-opacity=".45" stroke-width="1.4"/>
        </g>
        <g fill="#f4f4f5" fill-opacity=".7">
          <circle cx="-106" cy="58" r="5" fill="#00f0ff"/>
          <circle cx="-90" cy="58" r="5" fill="#ff55d2"/>
          <circle cx="-74" cy="58" r="5" fill="#7dff5a"/>
          <circle cx="-58" cy="58" r="5" fill="#f5f5ff"/>
        </g>
        <line x1="36" y1="58" x2="104" y2="58" ${base} stroke-opacity=".2" stroke-width="4"/>
        <line x1="36" y1="58" x2="76" y2="58" ${accent} stroke-width="4"/>
        <g stroke="#f4f4f5" stroke-opacity=".45" stroke-width="1.4" stroke-linecap="round">
          <path d="M-146 -96v10M-151 -91h10"/>
          <path d="M136 -100v8M132 -96h8"/>
        </g>
        <g fill="#c9d5ff" fill-opacity=".55">
          <circle cx="-142" cy="82" r="1.6"/><circle cx="136" cy="84" r="1.4"/><circle cx="152" cy="70" r="1.1"/><circle cx="-124" cy="98" r="1"/>
        </g>
      </g>
    </svg>`;
  }
  if (kind === 'stego') {
    return `<svg viewBox="0 0 420 250" role="img" aria-label="Image steganography line illustration">
      <g transform="translate(210 125)">
        <rect x="-126" y="-82" width="190" height="150" rx="16" ${base} fill="rgba(255,255,255,.02)"/>
        <circle cx="-74" cy="-50" r="10" fill="#6b8cff" fill-opacity=".9"/>
        <path d="M-110 44l40 -40 29 29 24 -22 36 32" ${base} stroke-opacity=".7"/>
        <g fill="#6b8cff" fill-opacity=".75">
          <rect x="-18" y="-64" width="7" height="7" rx="1.5"/>
          <rect x="-4" y="-50" width="7" height="7" rx="1.5" opacity=".6"/>
          <rect x="-34" y="-42" width="7" height="7" rx="1.5" opacity=".45"/>
        </g>
        <g transform="translate(80 18)">
          <rect x="-44" y="-44" width="88" height="88" rx="18" ${base} fill="rgba(255,255,255,.035)"/>
          <rect x="-20" y="-12" width="40" height="34" rx="8" ${accent} fill="rgba(107,140,255,.1)"/>
          <path d="M-11 -12v-8a11 11 0 0 1 22 0v8" ${accent}/>
          <circle cx="0" cy="5" r="4.5" fill="#6b8cff"/>
          <path d="M0 9v7" ${accent}/>
        </g>
        <g stroke="#f4f4f5" stroke-opacity=".45" stroke-width="1.4" stroke-linecap="round">
          <path d="M-142 -96v10M-147 -91h10"/>
          <path d="M112 -100v8M108 -96h8"/>
        </g>
        <g fill="#c9d5ff" fill-opacity=".55">
          <circle cx="-140" cy="84" r="1.6"/><circle cx="120" cy="94" r="1.4"/><circle cx="146" cy="72" r="1.1"/><circle cx="-122" cy="98" r="1.1"/>
        </g>
      </g>
    </svg>`;
  }
  // hands
  return `<svg viewBox="0 0 420 250" role="img" aria-label="Hand games line illustration">
    <g transform="translate(210 122)">
      <ellipse cx="0" cy="-4" rx="94" ry="86" ${base} stroke-opacity=".16" stroke-dasharray="2 9"/>
      <g fill="#f4f4f5" fill-opacity=".075" stroke="#f4f4f5" stroke-opacity=".85" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-34 76V28a13 13 0 0 1 26 0V8a13 13 0 0 1 26 0V4a13 13 0 0 1 26 0v8a13 13 0 0 1 26 0v34c0 26 -14 42 -40 42h-18c-24 0 -46 -12 -46 -12z" transform="translate(-7 -46)"/>
        <path d="M-57 -18c-18 -16 -34 -36 -28 -48 7 -13 26 3 42 22" transform="translate(0 6)"/>
      </g>
      <g ${accent} stroke-width="1.8">
        <circle cx="-92" cy="72" r="14"/>
        <circle cx="0" cy="94" r="14"/>
        <circle cx="92" cy="72" r="14"/>
      </g>
      <g fill="#f4f4f5" fill-opacity=".78">
        <circle cx="-97" cy="72" r="2.6"/>
        <path d="M-10 88l4 12M4 88l-4 12M-3 87v13" stroke="#6b8cff" stroke-width="1.8" stroke-linecap="round" fill="none"/>
        <circle cx="96" cy="72" r="2.8"/>
      </g>
      <path d="M-42 -74l18 -10 12 16 -18 10z" ${base} stroke-opacity=".55" transform="translate(52 4) rotate(22)"/>
      <path d="M-28 94c24 -10 56 -10 82 2" ${base} stroke-opacity=".22"/>
    </g>
  </svg>`;
}
