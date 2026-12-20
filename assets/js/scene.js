/*
 * The 3D stage: deep-space backdrop, the interactive constellation and the
 * morphing particle film used for the intro. Built on Three.js r160.
 */
import * as THREE from '../vendor/three.module.min.js';
import {
  buildGalaxyTarget,
  buildSparkFieldTarget,
  buildCanvasTarget,
  buildPortraitTarget,
  mulberry32
} from './scenes.js';

const FOV = 40;
const TAN_HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const TAU = Math.PI * 2;

const COLORS = {
  white: new THREE.Color('#f4f4f5'),
  paleBlue: new THREE.Color('#c9d5ff'),
  accent: new THREE.Color('#6b8cff'),
  warm: new THREE.Color('#ffe7d1')
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

/* Soft radial texture for glows and cores. */
function makeGlowTexture(size = 256, core = 0.0) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  if (core > 0) {
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(core * 0.35, 'rgba(255,255,255,.96)');
    g.addColorStop(core, 'rgba(255,255,255,.38)');
    g.addColorStop(Math.min(1, core * 2.1), 'rgba(255,255,255,.08)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    g.addColorStop(0, 'rgba(255,255,255,.95)');
    g.addColorStop(0.12, 'rgba(255,255,255,.58)');
    g.addColorStop(0.3, 'rgba(255,255,255,.2)');
    g.addColorStop(0.58, 'rgba(255,255,255,.055)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/* Cross-star flare texture for the main lights. */
function makeFlareTexture(size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  ctx.globalCompositeOperation = 'lighter';
  // horizontal ray
  for (let pass = 0; pass < 2; pass++) {
    const vertical = pass === 1;
    const g = vertical
      ? ctx.createLinearGradient(0, 0, 0, size)
      : ctx.createLinearGradient(0, 0, size, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.38, 'rgba(255,255,255,0.02)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.78)');
    g.addColorStop(0.62, 'rgba(255,255,255,0.02)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    if (vertical) ctx.fillRect(cx - 1.2, 0, 2.4, size);
    else ctx.fillRect(0, cx - 1.2, size, 2.4);
  }
  const rg = ctx.createRadialGradient(cx, cx, 0, cx, cx, size * 0.2);
  rg.addColorStop(0, 'rgba(255,255,255,.55)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/* Small round texture for beads travelling along the threads. */
function makeDotTexture(size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,255,255,.9)');
  g.addColorStop(0.6, 'rgba(255,255,255,.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

const PARTICLE_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  uniform float uPx;
  uniform float uDist;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float s = aSize * uPx * (uDist / max(5.0, -mv.z));
    gl_PointSize = clamp(s, 1.0, 30.0);
    vColor = aColor;
    vAlpha = aAlpha;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  precision highp float;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    if (d > 1.0) discard;
    float core = smoothstep(1.0, 0.0, d);
    float glow = pow(core, 2.7);
    vec3 col = vColor * (0.64 + glow * 0.82);
    float a = glow * 0.94 + core * 0.22;
    gl_FragColor = vec4(col, a * vAlpha * uOpacity);
  }
`;

const BG_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPx;
  varying vec3 vColor;
  varying float vTw;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.72 + 0.28 * sin(uTime * (0.55 + aPhase * 0.7) + aPhase * 19.0);
    gl_PointSize = clamp(aSize * uPx * (165.0 / max(8.0, -mv.z)), 1.0, 11.0);
    vColor = aColor;
    vTw = tw;
  }
`;

const BG_FRAG = /* glsl */ `
  precision highp float;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vTw;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c) * 2.0;
    if (d > 1.0) discard;
    float core = smoothstep(1.0, 0.0, d);
    float glow = pow(core, 2.2);
    gl_FragColor = vec4(vColor * (0.75 + glow * 0.6), (glow * 0.9 + core * 0.2) * vTw * uOpacity);
  }
`;

export class Universe {
  constructor(opts) {
    this.canvas = opts.canvas;
    this.labelsEl = opts.labelsEl;
    this.model = opts.model;
    this.reducedMotion = !!opts.reducedMotion;
    this.onNodeClick = opts.onNodeClick || (() => {});
    this.onHoverNode = opts.onHoverNode || (() => {});
    this.onBlankClick = opts.onBlankClick || (() => {});
    this.onFirstDrag = opts.onFirstDrag || (() => {});

    this.nodes = this.model.nodes;
    this.edges = this.model.edges;
    this.edgeMeta = [];
    this.nodeMap = new Map();
    this.ready = false;
    this.isMobile = false;
    this.W = 1;
    this.H = 1;
    this.dpr = 1;

    this.mode = 'gate'; // gate | intro | main
    this.time = 0;
    this.lastNow = 0;

    // constellation visibility
    this.mapOpacity = 0;
    this.youProgress = 0;
    this.labelsVisible = false;
    this.labelsHidden = false;
    this.interactive = true;
    this.panelOpen = false;

    // camera rig
    this.focus = new THREE.Vector3();
    this.dist = 12;
    this.orbit = { yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0 };
    this.pointer = { x: 0, y: 0, nx: 0, ny: 0 };
    this.fly = null;
    this.baseDist = 13;
    this.introDist = 10;
    this.overviewFocus = new THREE.Vector3();
    this.drag = null;
    this.hoverId = null;
    this.labelHoverId = null;
    this.selectedId = null;
    this.tmpV = new THREE.Vector3();
    this.tmpV2 = new THREE.Vector3();

    // constellation registry
    this.nodeObjs = new Map();
    this.labelEls = new Map();
    this.labelSizes = new Map();
    this.edgeObjs = [];
    this.constellation = null;

    // intro particles
    this.intro = {
      N: 0,
      points: null,
      geom: null,
      mat: null,
      curPos: null,
      curCol: null,
      curSize: null,
      curAlpha: null,
      fromPos: null,
      fromCol: null,
      fromSize: null,
      fromAlpha: null,
      toPos: null,
      toCol: null,
      toSize: null,
      toAlpha: null,
      delay: null,
      swirlX: null,
      swirlY: null,
      swirlZ: null,
      phase: null,
      freq: null,
      seed: null,
      opacity: 1,
      opacityFrom: 1,
      opacityTo: 1,
      opacityStart: 0,
      opacityDur: 0,
      drift: 0.02,
      swirl: 0.5,
      delaySpan: 0.35,
      start: 0,
      dur: 1,
      targetName: 'gate',
      targets: {},
      sceneDims: null
    };
    this.rng = mulberry32(20261218);
    this.targets = this.intro.targets;

    this._onResize = this._handleResize.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onPointerLeave = this._handlePointerLeave.bind(this);
    this._onWheel = this._handleWheel.bind(this);
    this._tick = this._tick.bind(this);
  }

  /* ------------------------------------------------------------------ init */

  async init() {
    // Ask for a context ourselves first so a missing GPU falls back quietly.
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return false;
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    } catch {
      return false;
    }
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch (err) {
      console.warn('WebGL could not start:', err);
      return false;
    }
    if (!this.renderer || !this.renderer.getContext()) return false;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 500);
    this.camera.position.set(0, 0, 12);

    this.glowTex = makeGlowTexture(256, 0);
    this.coreTex = makeGlowTexture(192, 0.2);
    this.flareTex = makeFlareTexture(512);
    this.dotTex = makeDotTexture(64);

    this._buildBackground();
    this._buildIntroParticles();

    // portrait for the opening scene
    await this._loadPortrait();

    this._measure();
    this._buildConstellation();
    this._bindEvents();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        for (const [id, el] of this.labelEls) {
          this.labelSizes.set(id, { w: el.offsetWidth || 90, h: el.offsetHeight || 25 });
        }
      });
    }

    // Start in gate: galaxy behind the copy
    this._setParticleTarget('gate', this.targets.gate, { instant: true });
    this._applyStage(this.mode, true);

    this.ready = true;
    this.lastNow = performance.now();
    requestAnimationFrame(this._tick);
    return true;
  }

  async _loadPortrait() {
    const img = new Image();
    img.decoding = 'async';
    const p = new Promise((resolve, reject) => {
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('portrait not found'));
    });
    img.src = 'assets/img/portrait.png';
    try {
      await p;
      this.portrait = img;
    } catch (err) {
      console.warn('Portrait image could not be loaded:', err);
      this.portrait = null;
    }
  }

  _buildBackground() {
    this.bgUniforms = {
      uTime: { value: 0 },
      uPx: { value: this.dpr },
      uOpacity: { value: 1 }
    };
    const count = 1500;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const rng = mulberry32(77123);
    const palette = [
      [0.95, 0.96, 1.0],
      [0.82, 0.88, 1.0],
      [1.0, 0.95, 0.88],
      [0.72, 0.8, 1.0]
    ];
    for (let i = 0; i < count; i++) {
      // A broad, deep shell of stars well behind the constellation.
      const x = (rng() - 0.5) * 170;
      const y = (rng() - 0.5) * 110;
      const z = -30 - rng() * 95;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      const c = palette[Math.floor(rng() * palette.length)];
      const bright = 0.38 + Math.pow(rng(), 2.4) * 0.62;
      col[i * 3] = c[0] * bright;
      col[i * 3 + 1] = c[1] * bright;
      col[i * 3 + 2] = c[2] * bright;
      size[i] = 0.7 + Math.pow(rng(), 3.4) * 2.6;
      phase[i] = rng();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: this.bgUniforms,
      vertexShader: BG_VERT,
      fragmentShader: BG_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.bgStars = new THREE.Points(geo, mat);
    this.bgStars.frustumCulled = false;
    this.bgStars.renderOrder = -10;
    this.scene.add(this.bgStars);

    // A few near dust motes for parallax.
    const dcount = 260;
    const dpos = new Float32Array(dcount * 3);
    const dcol = new Float32Array(dcount * 3);
    const dsize = new Float32Array(dcount);
    const dphase = new Float32Array(dcount);
    for (let i = 0; i < dcount; i++) {
      dpos[i * 3] = (rng() - 0.5) * 34;
      dpos[i * 3 + 1] = (rng() - 0.5) * 22;
      dpos[i * 3 + 2] = -6 - rng() * 20;
      const c = rng() < 0.25 ? [0.6, 0.72, 1.0] : [0.94, 0.94, 0.96];
      const b = 0.35 + rng() * 0.65;
      dcol[i * 3] = c[0] * b;
      dcol[i * 3 + 1] = c[1] * b;
      dcol[i * 3 + 2] = c[2] * b;
      dsize[i] = 0.6 + rng() * 1.8;
      dphase[i] = rng();
    }
    const dgeo = new THREE.BufferGeometry();
    dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    dgeo.setAttribute('aColor', new THREE.BufferAttribute(dcol, 3));
    dgeo.setAttribute('aSize', new THREE.BufferAttribute(dsize, 1));
    dgeo.setAttribute('aPhase', new THREE.BufferAttribute(dphase, 1));
    this.bgDust = new THREE.Points(dgeo, mat);
    this.bgDust.frustumCulled = false;
    this.bgDust.renderOrder = -9;
    this.scene.add(this.bgDust);

    // Big, very quiet bokeh spheres.
    this.bokehs = [];
    const bokehColors = ['#8ea2ff', '#ffffff', '#ffd7b0', '#6b8cff'];
    for (let i = 0; i < 16; i++) {
      const matb = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: new THREE.Color(bokehColors[i % bokehColors.length]),
        transparent: true,
        opacity: 0.04 + rng() * 0.065,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false
      });
      const s = new THREE.Sprite(matb);
      const scale = 5 + rng() * 12;
      s.scale.set(scale, scale, 1);
      const base = new THREE.Vector3((rng() - 0.5) * 44, (rng() - 0.5) * 28, -28 - rng() * 26);
      s.position.copy(base);
      s.renderOrder = -8;
      this.scene.add(s);
      this.bokehs.push({
        sprite: s,
        base,
        phase: rng() * TAU,
        drift: 1.2 + rng() * 2.4,
        baseOpacity: matb.opacity
      });
    }
  }

  /* ------------------------------------------------------- intro particle film */

  _buildIntroParticles() {
    const I = this.intro;
    const mobile = window.innerWidth <= 900 && window.innerHeight > 520;
    I.N = mobile ? 11000 : 16500;
    const N = I.N;
    I.curPos = new Float32Array(N * 3);
    I.curCol = new Float32Array(N * 3);
    I.curSize = new Float32Array(N);
    I.curAlpha = new Float32Array(N);
    I.fromPos = new Float32Array(N * 3);
    I.fromCol = new Float32Array(N * 3);
    I.fromSize = new Float32Array(N);
    I.fromAlpha = new Float32Array(N);
    I.toPos = new Float32Array(N * 3);
    I.toCol = new Float32Array(N * 3);
    I.toSize = new Float32Array(N);
    I.toAlpha = new Float32Array(N);
    I.delay = new Float32Array(N);
    I.swirlX = new Float32Array(N);
    I.swirlY = new Float32Array(N);
    I.swirlZ = new Float32Array(N);
    I.phase = new Float32Array(N);
    I.freq = new Float32Array(N);
    I.seed = new Float32Array(N);
    const rng = mulberry32(99417);
    for (let i = 0; i < N; i++) {
      // random-ish unit vector for mid-morph swirl
      const th = rng() * TAU;
      const ph = Math.acos(2 * rng() - 1);
      I.swirlX[i] = Math.sin(ph) * Math.cos(th);
      I.swirlY[i] = Math.sin(ph) * Math.sin(th);
      I.swirlZ[i] = Math.cos(ph) * 0.55;
      I.phase[i] = rng() * TAU;
      I.freq[i] = 0.22 + rng() * 0.55;
      I.seed[i] = rng();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(I.curPos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(I.curCol, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(I.curSize, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(I.curAlpha, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uPx: { value: 1 },
        uDist: { value: 10 },
        uOpacity: { value: 1 }
      },
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 5;
    this.scene.add(points);
    I.points = points;
    I.geom = geo;
    I.mat = mat;

    // Galaxy & spark field do not depend on viewport size.
    this.targets.gate = buildGalaxyTarget(N, mulberry32(101));
    this.targets.sparks = buildSparkFieldTarget(N, mulberry32(102), mobile ? 0.72 : 0.94);
  }

  prepareIntroTargets(force = false) {
    const I = this.intro;
    const W = this.W;
    const H = this.H;
    const aspect = W / H;
    const mobile = this.isMobile;
    const dimsKey = `${W}x${H}`;
    if (!force && I.sceneDims === dimsKey && I.targets.face) return;

    const viewH = 2 * this.introDist * TAN_HALF;
    const viewW = viewH * aspect;

    // Scenes (line art) sized to sit nicely in the middle of the screen.
    // On phones the art is larger than the narrow viewport so it still fills
    // the screen; the spare orbital dust is what gets cropped.
    let sceneW;
    let sceneH;
    if (mobile) {
      sceneW = 9.55;
      sceneH = 5.73;
    } else {
      sceneW = clamp(viewW * 0.64, 4.15, 7.45);
      sceneH = sceneW * 0.6;
      if (sceneH > viewH * 0.64) {
        sceneH = viewH * 0.64;
        sceneW = sceneH / 0.6;
      }
    }
    I.sceneDims = dimsKey;
    I.targets.todo = buildCanvasTarget('todo', I.N, mulberry32(301), { worldW: sceneW, worldH: sceneH, offsetY: 0.05 });
    I.targets.collage = buildCanvasTarget('collage', I.N, mulberry32(302), { worldW: sceneW, worldH: sceneH, offsetY: 0.05 });
    I.targets.hands = buildCanvasTarget('hands', I.N, mulberry32(303), { worldW: sceneW, worldH: sceneH, offsetY: 0.22 });

    // Portrait: crops in close on phones, shows head + shoulders on desktop.
    if (this.portrait) {
      const faceH = mobile ? viewH * 0.96 : viewH * 1.05;
      I.targets.face = buildPortraitTarget(this.portrait, I.N, mulberry32(304), {
        worldH: faceH,
        offsetY: mobile ? -0.18 : 0.12
      });
    } else {
      I.targets.face = I.targets.gate;
    }
  }

  _setParticleTarget(name, target, opts = {}) {
    const I = this.intro;
    const N = I.N;
    I.targetName = name;
    if (opts.instant) {
      I.toPos.set(target.pos);
      I.toCol.set(target.col);
      I.toSize.set(target.size);
      I.toAlpha.set(target.alpha);
      I.curPos.set(target.pos);
      I.curCol.set(target.col);
      I.curSize.set(target.size);
      I.curAlpha.set(target.alpha);
      I.delay.fill(0);
      I.start = 0;
      I.dur = 0.0001;
      I.delaySpan = 0.01;
      I.drift = opts.drift ?? 0.018;
      I.swirl = 0;
      I.locked = true;
      if (I.geom) I.geom.attributes.position.needsUpdate = true;
      return;
    }
    I.fromPos.set(I.curPos);
    I.fromCol.set(I.curCol);
    I.fromSize.set(I.curSize);
    I.fromAlpha.set(I.curAlpha);
    I.toPos.set(target.pos);
    I.toCol.set(target.col);
    I.toSize.set(target.size);
    I.toAlpha.set(target.alpha);
    const rng = mulberry32(500 + (I.targetName.charCodeAt(0) || 0) * 7 + Math.floor(this.time * 1000));
    I.delaySpan = opts.delaySpan ?? (this.reducedMotion ? 0.05 : 0.38);
    for (let i = 0; i < N; i++) {
      // centre-weighted delays: middle of the cloud moves first
      const r = rng();
      I.delay[i] = Math.pow(r, 1.25) * I.delaySpan;
    }
    I.start = this.time;
    I.dur = this.reducedMotion ? 0.35 : opts.dur ?? 1.7;
    I.drift = opts.drift ?? 0.02;
    I.swirl = this.reducedMotion ? 0 : opts.swirl ?? 0.55;
  }

  _writeParticleAttrs() {
    const I = this.intro;
    const N = I.N;
    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      const p = I.phase[i];
      const f = I.freq[i];
      const driftAmp = I.drift * (0.45 + 1.7 * I.seed[i]);
      const dx = Math.sin(this.time * f + p) * driftAmp;
      const dy = Math.cos(this.time * f * 0.83 + p * 1.7) * driftAmp;
      const dz = Math.sin(this.time * f * 0.61 + p * 0.9) * driftAmp * 0.8;
      I.curPos[i3] += dx;
      I.curPos[i3 + 1] += dy;
      I.curPos[i3 + 2] += dz;
    }
  }

  _updateIntroParticles(dt) {
    const I = this.intro;
    const N = I.N;
    // global opacity fade tween
    if (this.time < I.opacityStart + I.opacityDur) {
      const t = easeInOut(clamp((this.time - I.opacityStart) / I.opacityDur, 0, 1));
      I.opacity = I.opacityFrom + (I.opacityTo - I.opacityFrom) * t;
    } else {
      I.opacity = I.opacityTo;
    }
    I.mat.uniforms.uOpacity.value = I.opacity;
    I.mat.uniforms.uDist.value = this.dist;
    I.mat.uniforms.uPx.value = this.dpr * clamp(this.H / 900, 0.82, 1.25);
    I.points.visible = I.opacity > 0.003;

    const active = I.dur > 0 && this.time >= I.start && this.time < I.start + I.dur + 0.05;
    const cp = I.curPos;
    const cc = I.curCol;
    const cs = I.curSize;
    const ca = I.curAlpha;
    const fp = I.fromPos;
    const fc = I.fromCol;
    const fs = I.fromSize;
    const fa = I.fromAlpha;
    const tp = I.toPos;
    const tc = I.toCol;
    const ts = I.toSize;
    const ta = I.toAlpha;
    const T = this.time;
    const uRaw = (T - I.start) / I.dur;
    const u = clamp(uRaw, 0, 1);
    const denom = Math.max(0.05, 1 - I.delaySpan);
    const swirl = I.swirl;
    const drift = I.drift;

    // If morph has finished, lock destination buffers once and stop paying for interpolation.
    if (uRaw >= 1 + I.delaySpan / denom) {
      if (!I.locked) {
        cp.set(tp);
        cc.set(tc);
        cs.set(ts);
        ca.set(ta);
        I.locked = true;
        I.lockTarget = I.targetName;
      }
    } else {
      I.locked = false;
    }

    if (active) {
      const moving = uRaw < 1 + I.delaySpan / denom;
      if (moving) {
        for (let i = 0; i < N; i++) {
          const i3 = i * 3;
          let k = (u - I.delay[i]) / denom;
          k = k <= 0 ? 0 : k >= 1 ? 1 : k;
          const sm = k * k * (3 - 2 * k);
          const s = Math.sin(Math.PI * sm) * swirl;
          const x = fp[i3] + (tp[i3] - fp[i3]) * sm + I.swirlX[i] * s;
          const y = fp[i3 + 1] + (tp[i3 + 1] - fp[i3 + 1]) * sm + I.swirlY[i] * s;
          const z = fp[i3 + 2] + (tp[i3 + 2] - fp[i3 + 2]) * sm + I.swirlZ[i] * s;
          cp[i3] = x;
          cp[i3 + 1] = y;
          cp[i3 + 2] = z;
          cc[i3] = fc[i3] + (tc[i3] - fc[i3]) * sm;
          cc[i3 + 1] = fc[i3 + 1] + (tc[i3 + 1] - fc[i3 + 1]) * sm;
          cc[i3 + 2] = fc[i3 + 2] + (tc[i3 + 2] - fc[i3 + 2]) * sm;
          cs[i] = fs[i] + (ts[i] - fs[i]) * sm;
          ca[i] = fa[i] + (ta[i] - fa[i]) * sm;
        }
      }
    }

    // Idle drift after the morph has settled.
    if (drift > 0 && I.locked) {
      for (let i = 0; i < N; i++) {
        const i3 = i * 3;
        const p = I.phase[i];
        const f = I.freq[i];
        const amp = drift * (0.45 + 1.7 * I.seed[i]);
        cp[i3] = tp[i3] + Math.sin(T * f + p) * amp;
        cp[i3 + 1] = tp[i3 + 1] + Math.cos(T * f * 0.83 + p * 1.7) * amp;
        cp[i3 + 2] = tp[i3 + 2] + Math.sin(T * f * 0.61 + p * 0.9) * amp * 0.8;
      }
    } else if (uRaw >= 1 && drift > 0) {
      // settled but not yet locked
      for (let i = 0; i < N; i++) {
        const i3 = i * 3;
        const p = I.phase[i];
        const f = I.freq[i];
        const amp = drift * (0.45 + 1.7 * I.seed[i]) * Math.min(1, (uRaw - 1) * 4);
        cp[i3] = tp[i3] + Math.sin(T * f + p) * amp;
        cp[i3 + 1] = tp[i3 + 1] + Math.cos(T * f * 0.83 + p * 1.7) * amp;
        cp[i3 + 2] = tp[i3 + 2] + Math.sin(T * f * 0.61 + p * 0.9) * amp * 0.8;
      }
    }

    I.geom.attributes.position.needsUpdate = true;
    I.geom.attributes.aColor.needsUpdate = true;
    I.geom.attributes.aSize.needsUpdate = true;
    I.geom.attributes.aAlpha.needsUpdate = true;
  }

  _fadeIntro(to, dur) {
    const I = this.intro;
    I.opacityFrom = I.opacity;
    I.opacityTo = to;
    I.opacityStart = this.time;
    I.opacityDur = Math.max(0.001, this.reducedMotion ? Math.min(0.3, dur) : dur);
  }

  /* --------------------------------------------------------------- geometry */

  _measure() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    this.W = W;
    this.H = H;
    // Phones in portrait and small tablets get the bottom-sheet layout; short
    // landscape screens keep the desktop positions and a side panel (see CSS).
    this.isMobile = W <= 900 && H > 520;
    this.layoutMode = this.isMobile ? 'mobile' : 'desktop';
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (this.renderer) {
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(W, H, false);
    }
    if (this.camera) {
      this.camera.aspect = W / H;
      this.camera.updateProjectionMatrix();
    }
    this.introDist = Math.max(7.25 / (2 * TAN_HALF), (4.95 / (W / H)) / (2 * TAN_HALF));
    this._computeBaseCamera();
  }

  _computeBaseCamera() {
    const W = this.W;
    const H = this.H;
    const aspect = W / H;
    const pts = this.nodes.map((n) => this._nodePos(n));
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
    if (this.isMobile) {
      this.overviewFocus.set(0, 0.4, 0);
      const fx = 0;
      const fy = 0.4;
      const topPad = 104;
      const bottomPad = 104;
      const sidePad = 26;
      const halfHNeeded = Math.max(
        (maxY - fy + 0.55) / (1 - (2 * topPad) / H),
        (fy - minY + 0.25) / (1 - (2 * bottomPad) / H)
      );
      const halfWNeeded = Math.max(
        (maxX - fx + 0.75) / (1 - (2 * sidePad) / W),
        (fx - minX + 0.75) / (1 - (2 * sidePad) / W)
      );
      this.baseDist = clamp(Math.max(halfHNeeded / TAN_HALF, halfWNeeded / (TAN_HALF * aspect)), 11, 25);
    } else {
      const fx = -1.15;
      this.overviewFocus.set(fx, 0.62, 0);
      const fy = 0.62;
      const topPad = 94;
      const bottomPad = 108;
      const sidePad = 54;
      const halfHNeeded = Math.max(
        (maxY - fy + 0.5) / (1 - (2 * topPad) / H),
        (fy - minY + 0.25) / (1 - (2 * bottomPad) / H)
      );
      const halfWNeeded = Math.max(
        (maxX - fx + 0.95) / (1 - (2 * sidePad) / W),
        (fx - minX + 0.95) / (1 - (2 * sidePad) / W)
      );
      this.baseDist = clamp(Math.max(halfHNeeded / TAN_HALF, halfWNeeded / (TAN_HALF * aspect)), 10.5, 24);
    }
  }

  _nodePos(node) {
    const pos = node.pos[this.layoutMode] || node.pos.desktop;
    return new THREE.Vector3(pos[0], pos[1], pos[2] || 0);
  }

  _nodeRadius(id) {
    const n = this.nodeMap.get(id);
    if (!n) return 0.4;
    return n.kind === 'core' ? 0.62 : n.kind === 'hub' ? 0.52 : n.kind === 'you' ? 0.56 : 0.38;
  }

  _nodeColor(node) {
    if (node.kind === 'you') return COLORS.accent;
    if (node.kind === 'core') return COLORS.white;
    if (node.kind === 'hub') return COLORS.paleBlue;
    return COLORS.white;
  }

  _wireGeometry(kind) {
    switch (kind) {
      case 'icosa':
        return new THREE.IcosahedronGeometry(1, 0);
      case 'octa':
        return new THREE.OctahedronGeometry(1, 0);
      case 'tetra':
        return new THREE.TetrahedronGeometry(1, 0);
      case 'dodeca':
        return new THREE.DodecahedronGeometry(1, 0);
      case 'box':
        return new THREE.BoxGeometry(1.15, 1.15, 1.15);
      case 'torus':
        return new THREE.TorusGeometry(0.78, 0.3, 4, 8);
      default:
        return null;
    }
  }

  _buildConstellation() {
    if (this.constellation) {
      this.scene.remove(this.constellation);
      this.constellation.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
    }
    this.nodeObjs.clear();
    this.edgeObjs = [];
    this.labelEls.clear();
    this.labelSizes.clear();
    this.labelsEl.innerHTML = '';
    this.nodeMap.clear();

    const group = new THREE.Group();
    this.constellation = group;
    this.scene.add(group);

    // node positions
    for (const n of this.nodes) this.nodeMap.set(n.id, n);

    // edges first (so glows render over them)
    for (const edge of this.edges) {
      const a = this.nodeMap.get(edge.a);
      const b = this.nodeMap.get(edge.b);
      if (!a || !b) continue;
      const pa = this._nodePos(a);
      const pb = this._nodePos(b);
      const accent = !!edge.accent;
      const mid = pa.clone().add(pb).multiplyScalar(0.5);
      const dir = pb.clone().sub(pa);
      const len = dir.length() || 1;
      const perp = new THREE.Vector3(-dir.y, dir.x, 0).normalize();
      const bend = edge.bend !== undefined ? edge.bend : accent ? 0.2 : 0.075;
      const ctrl = mid.clone().add(perp.multiplyScalar(len * bend));
      if (accent) ctrl.z -= 0.4;
      const curve = new THREE.QuadraticBezierCurve3(pa, ctrl, pb);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(this.isMobile ? 44 : 64));
      const baseOpacity = accent ? 0.62 : 0.2;
      const lineMat = new THREE.LineBasicMaterial({
        color: accent ? COLORS.accent : COLORS.paleBlue,
        transparent: true,
        opacity: baseOpacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const line = new THREE.Line(lineGeo, lineMat);
      line.renderOrder = 0;
      group.add(line);

      // Travelling beads make the threads feel alive.
      const beadCount = accent ? (this.isMobile ? 11 : 18) : this.isMobile ? 5 : 9;
      const beadGeo = new THREE.BufferGeometry();
      beadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(beadCount * 3), 3));
      const beadMat = new THREE.PointsMaterial({
        map: this.dotTex,
        color: accent ? COLORS.accent : COLORS.white,
        size: accent ? 0.2 : 0.12,
        transparent: true,
        opacity: accent ? 0.95 : 0.62,
        depthWrite: false,
        sizeAttenuation: true,
        blending: THREE.AdditiveBlending
      });
      const beads = new THREE.Points(beadGeo, beadMat);
      beads.frustumCulled = false;
      beads.renderOrder = 1;
      group.add(beads);

      this.edgeObjs.push({
        edge,
        curve,
        line,
        beads,
        beadCount,
        accent,
        baseOpacity,
        beadPhases: new Float32Array(beadCount).map((_, i) => i / beadCount + (accent ? 0.03 : 0.07) * (i % 3)),
        beadSpeeds: new Float32Array(beadCount).map((_, i) => 0.055 + (i % 4) * 0.011 + (accent ? 0.02 : 0)),
        vis: 1
      });
    }

    // nodes
    for (const n of this.nodes) {
      const pos = this._nodePos(n);
      const color = this._nodeColor(n);
      const kind = n.kind || 'project';
      const baseSize = kind === 'core' ? 1.0 : kind === 'hub' ? 0.78 : kind === 'you' ? 0.82 : 0.62;
      const obj = new THREE.Group();
      obj.position.copy(pos);

      const haloMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
      });
      const halo = new THREE.Sprite(haloMat);
      const haloSize = (kind === 'core' ? 5.4 : kind === 'hub' ? 3.8 : kind === 'you' ? 4.6 : 2.9);
      halo.scale.set(haloSize, haloSize, 1);
      halo.renderOrder = 2;
      obj.add(halo);

      const midMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: kind === 'you' ? COLORS.accent : COLORS.white,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
      });
      const mid = new THREE.Sprite(midMat);
      const midSize = (kind === 'core' ? 1.55 : kind === 'hub' ? 1.15 : 0.94) * (kind === 'you' ? 1.15 : 1);
      mid.scale.set(midSize, midSize, 1);
      mid.renderOrder = 3;
      obj.add(mid);

      const coreMat = new THREE.SpriteMaterial({
        map: this.coreTex,
        color: kind === 'you' ? new THREE.Color('#b9c9ff') : new THREE.Color('#ffffff'),
        transparent: true,
        opacity: 1,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending
      });
      const core = new THREE.Sprite(coreMat);
      const coreSize = (kind === 'core' ? 0.72 : kind === 'hub' ? 0.55 : kind === 'you' ? 0.62 : 0.44);
      core.scale.set(coreSize, coreSize, 1);
      core.renderOrder = 4;
      obj.add(core);

      let flare = null;
      if (kind === 'core' || kind === 'hub' || kind === 'you') {
        const flareMat = new THREE.SpriteMaterial({
          map: this.flareTex,
          color: kind === 'you' ? COLORS.accent : COLORS.white,
          transparent: true,
          opacity: kind === 'core' ? 0.55 : kind === 'you' ? 0.4 : 0.3,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending
        });
        flare = new THREE.Sprite(flareMat);
        const fs = kind === 'core' ? 2.8 : kind === 'you' ? 2.4 : 1.8;
        flare.scale.set(fs, fs, 1);
        flare.renderOrder = 4;
        obj.add(flare);
      }

      let wire = null;
      if (n.wire) {
        const geo = this._wireGeometry(n.wire);
        if (geo) {
          const edges = new THREE.EdgesGeometry(geo);
          geo.dispose();
          const wr = kind === 'hub' ? 0.6 : 0.36;
          const wmat = new THREE.LineBasicMaterial({
            color: kind === 'hub' ? COLORS.paleBlue : COLORS.white,
            transparent: true,
            opacity: kind === 'hub' ? 0.42 : 0.34,
            depthWrite: false,
            blending: THREE.AdditiveBlending
          });
          wire = new THREE.LineSegments(edges, wmat);
          wire.scale.setScalar(wr);
          wire.renderOrder = 1;
          obj.add(wire);
        }
      }

      group.add(obj);
      this.nodeObjs.set(n.id, {
        node: n,
        pos,
        obj,
        halo,
        mid,
        core,
        flare,
        wire,
        color,
        kind,
        baseSize,
        baseHaloSize: haloSize,
        baseMidSize: midSize,
        baseCoreSize: coreSize,
        baseFlareSize: flare ? flare.scale.x : 1,
        baseOpacity: { halo: haloMat.opacity, mid: midMat.opacity, core: coreMat.opacity, flare: flare ? flare.material.opacity : 0, wire: wire ? wire.material.opacity : 0 },
        vis: 1,
        hover: 0,
        active: 1,
        rot: Math.random() * TAU,
        phase: Math.random() * TAU
      });
    }

    // DOM labels — follow the model order so new projects appear automatically.
    const order = this.nodes.map((n) => n.id);
    for (const id of order) {
      const n = this.nodeMap.get(id);
      if (!n) continue;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'star-label' + (n.kind === 'core' ? ' big' : n.kind === 'you' ? ' you' : '');
      el.dataset.node = n.id;
      el.setAttribute('aria-label', `Open ${n.label}`);
      el.innerHTML = `<span class="pip" aria-hidden="true"></span><span>${n.label}</span>`;
      el.style.opacity = '0';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onNodeClick(n.id);
      });
      el.addEventListener('pointerenter', () => {
        this.labelHoverId = n.id;
        this._refreshHover();
      });
      el.addEventListener('pointerleave', () => {
        if (this.labelHoverId === n.id) this.labelHoverId = null;
        this._refreshHover();
      });
      el.addEventListener('focus', () => {
        this.labelHoverId = n.id;
        this._refreshHover();
      });
      el.addEventListener('blur', () => {
        if (this.labelHoverId === n.id) this.labelHoverId = null;
        this._refreshHover();
      });
      this.labelsEl.appendChild(el);
      this.labelEls.set(n.id, el);
      const sz = { w: el.offsetWidth || 90, h: el.offsetHeight || 25 };
      this.labelSizes.set(n.id, sz);
      this.nodeObjs.get(n.id).el = el;
    }
  }

  _refreshHover() {
    if (!this.interactive) {
      this.canvas.style.cursor = 'default';
      return;
    }
    const id = this.labelHoverId || this.hoverId;
    this.canvas.style.cursor = this.panelOpen ? 'default' : id ? 'pointer' : 'grab';
    this.onHoverNode(id);
  }

  /* -------------------------------------------------------------- events */

  _bindEvents() {
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        // app handles Escape; nothing to do here
      }
    });
  }

  _handleResize() {
    const wasMobile = this.isMobile;
    const prevW = this.W;
    const prevH = this.H;
    this._measure();
    this.prepareIntroTargets(true);
    if (wasMobile !== this.isMobile) {
      const selected = this.selectedId;
      this._buildConstellation();
      if (selected) this.setSelected(selected);
      this._applyStage(this.mode, true);
    }
    // Refit the camera and label boxes for the new aspect.
    for (const [id, el] of this.labelEls) {
      this.labelSizes.set(id, { w: el.offsetWidth || 90, h: el.offsetHeight || 25 });
    }
    if (this.mode === 'gate' || this.mode === 'intro') {
      if (!this.fly) {
        this.focus.set(0, this.mode === 'gate' ? this._gateFocusY() : 0, 0);
        this.dist = this.introDist;
      }
    } else if (this.mode === 'main' && !this.fly) {
      this.focus.copy(this.selectedId ? this._focusFor(this.selectedId) : this.overviewFocus);
      this.dist = this.selectedId ? this._focusDist() : this.baseDist;
    }
    this.pointer.x = prevW ? this.pointer.x : 0;
    this.pointer.y = prevH ? this.pointer.y : 0;
  }

  _handlePointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (this.mode !== 'main' || this.labelsHidden || !this.interactive) return;
    this.drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: 0,
      yaw: this.orbit.targetYaw,
      pitch: this.orbit.targetPitch,
      dragging: false
    };
  }

  _handlePointerMove(e) {
    const W = this.W;
    const H = this.H;
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    this.pointer.nx = (e.clientX / W - 0.5) * 2;
    this.pointer.ny = (e.clientY / H - 0.5) * 2;

    if (this.mode !== 'main' || !this.interactive) {
      this.hoverId = null;
      return;
    }

    if (this.drag) {
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      const moved = Math.hypot(dx, dy);
      if (moved > 4) {
        this.drag.dragging = true;
        document.body.classList.add('is-dragging');
        if (!this.drag.first) {
          this.drag.first = true;
          this.onFirstDrag();
        }
      }
      if (this.drag.dragging) {
        const limit = this.isMobile ? 0.45 : 0.36;
        this.orbit.targetYaw = clamp(this.drag.yaw - dx * 0.0024, -limit, limit);
        this.orbit.targetPitch = clamp(this.drag.pitch + dy * 0.0018, -0.26, 0.26);
      }
      return;
    }

    // Hover hit test in screen space (cheap, 7 nodes)
    if (this.labelsHidden || this.mapOpacity < 0.4 || this.panelOpen) {
      if (this.hoverId) {
        this.hoverId = null;
        this._refreshHover();
      }
      return;
    }
    this.hoverId = this._hitTest(e.clientX, e.clientY);
    this._refreshHover();
  }

  _handlePointerUp(e) {
    if (!this.drag) return;
    const d = this.drag;
    this.drag = null;
    document.body.classList.remove('is-dragging');
    if (this.mode !== 'main' || this.labelsHidden || !this.interactive) return;
    if (d.dragging) {
      // keep the user's angle after a drag; ease it back very slowly so the map stays explorable
      return;
    }
    const hit = this._hitTest(e.clientX, e.clientY, 32);
    if (hit) {
      this.onNodeClick(hit);
    } else {
      this.onBlankClick();
    }
  }

  _handlePointerLeave() {
    if (!this.drag) {
      this.hoverId = null;
      this.pointer.nx = 0;
      this.pointer.ny = 0;
      this._refreshHover();
    }
  }

  _handleWheel(e) {
    if (this.mode !== 'main' || this.labelsHidden || !this.interactive) return;
    e.preventDefault();
    const factor = Math.exp(clamp(e.deltaY, -120, 120) * 0.0011);
    this.zoom = clamp((this.zoom || 1) * factor, 0.86, 1.12);
    if (!this.fly) {
      this.dist = clamp(this.baseDist * (this.selectedId ? this._focusDist() / this.baseDist : 1) * (this.zoom || 1), 6, 30);
    }
  }

  _hitTest(x, y, pad = 24) {
    if (!this.camera || this.mapOpacity < 0.35) return null;
    let best = null;
    let bestD = Infinity;
    for (const n of this.nodes) {
      if (n.kind === 'you' && this.youProgress < 0.35) continue;
      const pos = this._nodePos(n);
      const v = this.tmpV.copy(pos).project(this.camera);
      if (v.z > 1 || v.z < -1) continue;
      const sx = (v.x * 0.5 + 0.5) * this.W;
      const sy = (-v.y * 0.5 + 0.5) * this.H;
      const d = Math.hypot(sx - x, sy - y);
      const limit = pad + (n.kind === 'core' ? 12 : 0);
      if (d < limit && d < bestD) {
        // skip if behind the open panel (desktop)
        if (this.panelOpen && !this.isMobile && sx > this.W - 455) continue;
        bestD = d;
        best = n.id;
      }
    }
    return best;
  }

  /* ------------------------------------------------------------ stage control */

  _applyStage(mode, instant = false) {
    const isNowMain = mode === 'main';
    this.labelsEl.style.opacity = this.labelsVisible && !this.labelsHidden && this.mapOpacity > 0.25 ? '1' : '0';
    const clickable = this.labelsVisible && !this.labelsHidden && this.mapOpacity > 0.5 && this.interactive;
    // The layer itself must stay transparent to pointer events so the canvas can be dragged;
    // each label button handles its own pointer-events.
    this.labelsEl.style.pointerEvents = 'none';
    this.labelsEl.inert = !clickable;
    this.canvas.style.cursor = isNowMain && !this.panelOpen && this.interactive ? 'grab' : 'default';
    if (isNowMain) {
      this.bgUniforms.uOpacity.value = 1;
    }
  }

  showGate() {
    this.mode = 'gate';
    this.interactive = false;
    this.selectedId = null;
    this.panelOpen = false;
    this.mapOpacity = 0;
    this.youProgress = 0;
    this.labelsVisible = false;
    this.labelsHidden = false;
    this.hoverId = null;
    this.labelHoverId = null;
    this._setParticleTarget('gate', this.targets.gate, { instant: true, drift: 0.022 });
    this.intro.opacity = 1;
    this.intro.opacityFrom = 1;
    this.intro.opacityTo = 1;
    this.intro.opacityStart = 0;
    this.intro.opacityDur = 0.001;
    this.intro.points.visible = true;
    this.focus.set(0, this._gateFocusY(), 0);
    this.dist = this.introDist;
    this.orbit.yaw = this.orbit.pitch = this.orbit.targetYaw = this.orbit.targetPitch = 0;
    this.fly = null;
    this._applyStage('gate', true);
  }

  _gateFocusY() {
    return this.isMobile ? -1.7 : -1.18;
  }

  startIntro() {
    const fromGate = this.mode === 'gate' && Math.abs(this.focus.y - this._gateFocusY()) < 0.2;
    this.mode = 'intro';
    this.interactive = false;
    this.selectedId = null;
    this.panelOpen = false;
    this.mapOpacity = 0;
    this.youProgress = 0;
    this.labelsVisible = false;
    this.labelsHidden = false;
    this.hoverId = null;
    this.labelHoverId = null;
    this.orbit.yaw = this.orbit.pitch = this.orbit.targetYaw = this.orbit.targetPitch = 0;
    if (fromGate) {
      // glide the cloud from above the gate copy to the centre while the face forms
      this._flyTo(new THREE.Vector3(0, 0, 0), this.introDist, 1.0);
    } else {
      this.focus.set(0, 0, 0);
      this.dist = this.introDist;
      this.fly = null;
    }
    this.prepareIntroTargets();
    this._fadeIntro(1, 0.01);
    this.setIntroScene('face', { dur: 1.5, swirl: 0.55, delaySpan: 0.4, drift: 0.018 });
    this._applyStage('intro', true);
  }

  setIntroScene(name, opts = {}) {
    if (this.mode !== 'intro' && this.mode !== 'gate') return;
    const target = this.targets[name];
    if (!target) return;
    this._setParticleTarget(name, target, opts);
    if (name === 'sparks') {
      this.intro.drift = 0.035;
    }
  }

  /* Replay: reset the constellation and bring the particle cloud back. */
  resetForIntro() {
    this.selectedId = null;
    this.panelOpen = false;
    this.mapOpacity = 0;
    this.youProgress = 0;
    this.labelsVisible = false;
    this.labelsHidden = false;
    this.hoverId = null;
    this.labelHoverId = null;
    this.orbit.targetYaw = 0;
    this.orbit.targetPitch = 0;
    this.orbit.yaw = 0;
    this.orbit.pitch = 0;
    this.mode = 'intro';
    this.interactive = false;
    this._setParticleTarget('gate', this.targets.gate, { instant: true, drift: 0.022 });
    this.intro.opacity = 1;
    this.intro.points.visible = true;
    this._fadeIntro(1, 0.01);
    this.prepareIntroTargets();
    this._applyStage('intro', true);
    // glide the camera back to the intro position
    this._flyTo(new THREE.Vector3(0, 0, 0), this.introDist, this.selectedId ? 0.7 : 0.65);
    // slight delay before the face begins to form
    this._pendingFace = { at: this.time + (this.fly ? Math.min(0.5, (this.fly.dur / 1000) * 0.55) : 0.1) };
  }

  revealMap({ instant = false } = {}) {
    const dur = instant || this.reducedMotion ? 0.01 : 1.7;
    this._fadeIntro(0, instant ? 0.01 : 1.55);
    this.mapOpacity = instant ? 1 : 0;
    this.youProgress = instant ? 1 : 0;
    this.labelsVisible = true;
    this.interactive = false;
    this._applyStage('main', instant);
    this.mode = 'main';
    this.orbit.yaw = this.orbit.pitch = this.orbit.targetYaw = this.orbit.targetPitch = 0;
    this._flyTo(this.overviewFocus, this.baseDist, dur);
  }

  revealYou({ instant = false } = {}) {
    if (instant) {
      this.youProgress = 1;
    } else {
      this._youTween = { from: this.youProgress, to: 1, start: this.time, dur: this.reducedMotion ? 0.25 : 1.5 };
    }
  }

  finishIntro() {
    const I = this.intro;
    I.opacityTo = 0;
    I.opacityFrom = 0;
    I.opacity = 0;
    I.points.visible = false;
    this.mapOpacity = 1;
    this.youProgress = 1;
    this.labelsVisible = true;
    this.interactive = true;
    this.mode = 'main';
    this._applyStage('main', true);
    if (!this.fly) {
      this.focus.copy(this.overviewFocus);
      this.dist = this.baseDist;
    }
  }

  showMainDirect() {
    this.mode = 'main';
    this.interactive = true;
    this.mapOpacity = 1;
    this.youProgress = 1;
    this.labelsVisible = true;
    this.labelsHidden = false;
    this.selectedId = null;
    this.panelOpen = false;
    this.intro.opacity = 0;
    this.intro.opacityTo = 0;
    this.intro.points.visible = false;
    this.focus.copy(this.overviewFocus);
    this.dist = this.baseDist;
    this.fly = null;
    this.orbit.yaw = this.orbit.pitch = this.orbit.targetYaw = this.orbit.targetPitch = 0;
    this._applyStage('main', true);
  }

  /* -------------------------------------------------------------- navigation */

  _focusDist() {
    if (this.isMobile) return this.baseDist * 0.8;
    return this.baseDist * (this.W > 1200 ? 0.7 : 0.74);
  }

  _focusFor(id) {
    const n = this.nodeMap.get(id);
    if (!n) return this.overviewFocus.clone();
    const P = this._nodePos(n);
    const dist = this._focusDist();
    const halfH = dist * TAN_HALF;
    const halfW = halfH * (this.W / this.H);
    if (this.isMobile) {
      const panelH = Math.min(this.H * 0.67, 620);
      const sheetTop = this.H - panelH - 9;
      const topInset = 108;
      const centerY = (topInset + sheetTop) / 2 + 4;
      const fracY = clamp(centerY / this.H, 0.12, 0.45);
      const ndcY = 1 - 2 * fracY;
      const fx = P.x;
      const fy = P.y - ndcY * halfH;
      return new THREE.Vector3(fx, fy, 0);
    }
    const panelW = Math.min(424, this.W - 52) + 26;
    const usable = this.W - 450;
    const fracX = (usable / 2) / this.W;
    const ndcX = 2 * fracX - 1;
    const fx = P.x - ndcX * halfW;
    const fy = P.y + 0.1;
    return new THREE.Vector3(fx, fy, 0);
  }

  setSelected(id) {
    this.selectedId = id || null;
    for (const [nid, obj] of this.nodeObjs) {
      const el = obj.el;
      if (el) el.classList.toggle('selected', nid === id);
    }
    const active = new Set();
    if (id) {
      active.add(id);
      for (const e of this.edges) {
        if (e.a === id) active.add(e.b);
        if (e.b === id) active.add(e.a);
      }
    }
    this.activeSet = id ? active : null;
  }

  setPanelOpen(open) {
    this.panelOpen = !!open;
    this.canvas.style.cursor = open ? 'default' : 'grab';
  }

  focusNode(id, { animate = true } = {}) {
    const node = this.nodeMap.get(id);
    if (!node) return;
    this.selectedId = id;
    this.panelOpen = true;
    this.setSelected(id);
    this.orbit.targetYaw = 0;
    this.orbit.targetPitch = 0;
    this.zoom = 1;
    const to = this._focusFor(id);
    const d = this._focusDist();
    this._flyTo(to, d, animate && !this.reducedMotion ? 1.25 : 0.01);
    this._applyStage('main', true);
  }

  overview({ animate = true } = {}) {
    this.selectedId = null;
    this.panelOpen = false;
    this.setSelected(null);
    this.orbit.targetYaw = 0;
    this.orbit.targetPitch = 0;
    this.zoom = 1;
    this._flyTo(this.overviewFocus, this.baseDist, animate && !this.reducedMotion ? 1.2 : 0.01);
    this._applyStage('main', true);
  }

  _flyTo(focus, dist, dur = 1.2) {
    if (dur <= 0.02) {
      this.focus.copy(focus);
      this.dist = dist;
      this.fly = null;
      return;
    }
    this.fly = {
      fromFocus: this.focus.clone(),
      toFocus: focus.clone(),
      fromDist: this.dist,
      toDist: dist,
      start: performance.now(),
      dur: dur * 1000
    };
  }

  setLabelsHidden(hidden) {
    this.labelsHidden = !!hidden;
    this.labelsEl.style.opacity = hidden || !this.labelsVisible || this.mapOpacity < 0.25 ? '0' : '1';
    const clickable = !hidden && this.labelsVisible && this.mapOpacity > 0.5 && this.interactive;
    this.labelsEl.style.pointerEvents = 'none';
    this.labelsEl.inert = !clickable;
  }

  setInteractive(on) {
    this.interactive = !!on;
    if (!this.interactive) {
      this.drag = null;
      this.hoverId = null;
      this.canvas.style.cursor = 'default';
    } else {
      this.canvas.style.cursor = this.panelOpen ? 'default' : 'grab';
    }
    const clickable = this.labelsVisible && !this.labelsHidden && this.mapOpacity > 0.5 && this.interactive;
    this.labelsEl.style.pointerEvents = 'none';
    this.labelsEl.inert = !clickable;
  }

  setHoverFromLabel(id) {
    this.labelHoverId = id || null;
    this._refreshHover();
  }

  /* ------------------------------------------------------------------ frame */

  _tick(now) {
    requestAnimationFrame(this._tick);
    if (!this.ready) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
    this.lastNow = now;
    this.time += dt;
    const T = this.time;

    // background twinkle & bokeh drift
    this.bgUniforms.uTime.value = T;
    this.bgUniforms.uPx.value = this.dpr * clamp(this.H / 900, 0.72, 1.25);
    for (const b of this.bokehs) {
      b.sprite.position.x = b.base.x + Math.sin(T * 0.035 + b.phase) * b.drift;
      b.sprite.position.y = b.base.y + Math.cos(T * 0.028 + b.phase * 1.4) * b.drift * 0.6;
      b.sprite.material.opacity = b.baseOpacity * (0.82 + 0.18 * Math.sin(T * 0.21 + b.phase));
    }

    // pending face after a reset/replay
    if (this._pendingFace && T >= this._pendingFace.at) {
      this._pendingFace = null;
      this.setIntroScene('face', { dur: 1.6, swirl: 0.55, delaySpan: 0.4, drift: 0.018 });
    }

    // you progress tween
    if (this._youTween) {
      const yt = clamp((T - this._youTween.start) / this._youTween.dur, 0, 1);
      this.youProgress = this._youTween.from + (this._youTween.to - this._youTween.from) * easeInOut(yt);
      if (yt >= 1) this._youTween = null;
    }

    // map fade-in
    if (this.mode === 'main' && this.mapOpacity < 1 && !this._mapFadeStart) {
      this._mapFadeStart = T;
    }
    if (this.mode === 'main' && this.mapOpacity < 1) {
      const mt = clamp((T - this._mapFadeStart) / (this.reducedMotion ? 0.15 : 1.9), 0, 1);
      this.mapOpacity = easeInOut(mt);
      if (mt >= 1) this._mapFadeStart = null;
    } else if (this.mode !== 'main') {
      this._mapFadeStart = null;
    }

    // camera fly tween
    if (this.fly) {
      const t = clamp((now - this.fly.start) / this.fly.dur, 0, 1);
      const e = easeInOut(t);
      this.focus.lerpVectors(this.fly.fromFocus, this.fly.toFocus, e);
      this.dist = this.fly.fromDist + (this.fly.toDist - this.fly.fromDist) * e;
      if (t >= 1) this.fly = null;
    }

    // intro particle film
    this._updateIntroParticles(dt);

    // idle motion & orbit
    const idleY = this.reducedMotion ? 0 : Math.sin(T * 0.07) * 0.038 + this.pointer.nx * 0.022;
    const idleX = this.reducedMotion ? 0 : Math.sin(T * 0.055 + 1.3) * 0.022 - this.pointer.ny * 0.015;
    this.orbit.yaw = damp(this.orbit.yaw, this.orbit.targetYaw, 5.5, dt);
    this.orbit.pitch = damp(this.orbit.pitch, this.orbit.targetPitch, 5.5, dt);
    const yaw = this.orbit.yaw + idleY;
    const pitch = clamp(this.orbit.pitch + idleX, -0.42, 0.42);
    const cosP = Math.cos(pitch);
    this.camera.position.set(
      this.focus.x + this.dist * Math.sin(yaw) * cosP,
      this.focus.y + this.dist * Math.sin(pitch),
      this.focus.z + this.dist * Math.cos(yaw) * cosP
    );
    this.camera.lookAt(this.focus);
    this.camera.updateMatrixWorld();

    this._updateConstellation(T, dt);
    this._updateLabels(T, dt, now);

    this.renderer.render(this.scene, this.camera);
  }

  _updateConstellation(T, dt) {
    if (!this.constellation) return;
    const visible = this.mapOpacity > 0.002;
    this.constellation.visible = visible;
    if (!visible) return;

    const map = this.mapOpacity;
    const hoverId = this.labelHoverId || this.hoverId;
    const selected = this.selectedId;
    const anyFocus = selected || hoverId;
    const active = this.activeSet;
    const hoverSet = new Set();
    if (hoverId) {
      hoverSet.add(hoverId);
      for (const e of this.edges) {
        if (e.a === hoverId) hoverSet.add(e.b);
        if (e.b === hoverId) hoverSet.add(e.a);
      }
    }

    const k = 1 - Math.exp(-6.5 * dt);

    // edges
    for (const eo of this.edgeObjs) {
      let target = 1;
      const isYouEdge = eo.accent;
      let focusedEdge = false;
      if (hoverId) {
        focusedEdge = eo.edge.a === hoverId || eo.edge.b === hoverId;
        target = focusedEdge ? 1.75 : 0.34;
      } else if (selected && active) {
        focusedEdge = active.has(eo.edge.a) && active.has(eo.edge.b);
        target = focusedEdge ? 1.85 : 0.26;
      }
      // you edge fades with youProgress
      const youMul = isYouEdge ? this.youProgress : 1;
      eo.vis += (target - eo.vis) * k;
      const alphaMul = map * eo.vis * youMul;
      eo.line.material.opacity = eo.baseOpacity * alphaMul;
      eo.beads.material.opacity = (eo.accent ? 0.95 : 0.62) * alphaMul;
      if (alphaMul < 0.004) {
        eo.beads.visible = false;
        continue;
      }
      eo.beads.visible = true;
      const arr = eo.beads.geometry.attributes.position.array;
      for (let j = 0; j < eo.beadCount; j++) {
        let u = (eo.beadPhases[j] + T * eo.beadSpeeds[j]) % 1;
        if (u < 0) u += 1;
        const p = eo.curve.getPoint(u, this.tmpV2);
        arr[j * 3] = p.x + Math.sin(T * 0.7 + j * 1.9) * 0.02;
        arr[j * 3 + 1] = p.y + Math.cos(T * 0.6 + j * 2.3) * 0.02;
        arr[j * 3 + 2] = p.z;
      }
      eo.beads.geometry.attributes.position.needsUpdate = true;
    }

    // nodes
    for (const [id, o] of this.nodeObjs) {
      const isYou = o.kind === 'you';
      const yMul = isYou ? this.youProgress : 1;
      let target = 1;
      const isHover = hoverId === id;
      const isSel = selected === id;
      let isActive = true;
      if (hoverId) {
        isActive = hoverSet.has(id);
        target = isHover ? 1.75 : isActive ? 1.08 : 0.42;
      } else if (selected && active) {
        isActive = active.has(id);
        target = isSel ? 1.9 : isActive ? 1.12 : 0.42;
      }
      o.vis += (target - o.vis) * k;
      const pulse = 1 + Math.sin(T * 0.85 + o.phase) * 0.035 + (isSel ? Math.sin(T * 2.1) * 0.025 : 0);
      const op = map * o.vis * yMul;
      const base = o.baseOpacity;

      o.halo.material.opacity = base.halo * op * pulse;
      o.mid.material.opacity = Math.min(1, base.mid * op * (1 + (o.vis - 1) * 0.35));
      o.core.material.opacity = Math.min(1, base.core * op);
      const sizeBoost = 1 + (o.vis - 1) * 0.22 + (isSel ? 0.06 : 0) + Math.sin(T * 0.85 + o.phase) * 0.018;
      o.halo.scale.setScalar(o.baseHaloSize * sizeBoost);
      o.mid.scale.setScalar(o.baseMidSize * (1 + (o.vis - 1) * 0.14));
      o.core.scale.setScalar(o.baseCoreSize * (1 + (sizeBoost - 1) * 0.5));

      if (o.flare) {
        o.flare.material.opacity = base.flare * op * (0.8 + 0.2 * Math.sin(T * 0.6 + o.phase));
        o.flare.scale.setScalar(o.baseFlareSize * (1 + (o.vis - 1) * 0.12));
        o.flare.material.rotation = Math.sin(T * 0.07 + o.phase) * 0.06;
      }
      if (o.wire) {
        o.wire.material.opacity = base.wire * op * (0.82 + (o.vis - 1) * 0.4);
        o.wire.rotation.y = T * (id === 'work' ? 0.12 : 0.2) + o.rot;
        o.wire.rotation.x = Math.sin(T * 0.17 + o.rot) * 0.3 + 0.22;
        o.wire.rotation.z = Math.cos(T * 0.11 + o.phase) * 0.16;
        o.wire.scale.setScalar((o.kind === 'hub' ? 0.6 : 0.36) * (1 + (o.vis - 1) * 0.08));
      }
      o.obj.visible = op > 0.003;
    }

    // if hover ended and label classes need clearing
    for (const [id, el] of this.labelEls) {
      el.classList.toggle('hot', hoverId === id);
    }
  }

  _updateLabels(T, dt, now) {
    const show = this.labelsVisible && !this.labelsHidden && this.mapOpacity > 0.02;
    this.labelsEl.style.opacity = show ? '1' : '0';
    const clickable = show && this.mapOpacity > 0.5 && this.interactive;
    this.labelsEl.style.pointerEvents = 'none';
    this.labelsEl.inert = !clickable;
    if (!show && !this.labelsVisible) return;
    if (!show) return;

    const W = this.W;
    const H = this.H;
    const mobile = this.isMobile;
    const topPad = mobile ? (this.mode === 'main' ? 104 : 70) : 86;
    const bottomPad = this.panelOpen && mobile ? 0 : mobile ? 86 : 74;
    const leftPad = mobile ? 10 : 20;
    const rightPad = this.panelOpen && !mobile ? Math.min(424, W - 52) + 44 : mobile ? 10 : 22;
    const maxX = W - rightPad;
    const maxY = this.panelOpen && mobile ? H : H - bottomPad;

    const selected = this.selectedId;
    const hoverId = this.labelHoverId || this.hoverId;
    const panelInset = this.panelOpen && !mobile ? Math.min(424, W - 52) + 26 : 0;
    const usableW = W - panelInset;

    const items = [];
    for (const n of this.nodes) {
      const el = this.labelEls.get(n.id);
      if (!el) continue;
      const obj = this.nodeObjs.get(n.id);
      const pos = obj.pos;
      const v = this.tmpV.copy(pos).project(this.camera);
      if (v.z > 1 || v.z < -1) {
        obj.labelTargetOpacity = 0;
        continue;
      }
      const sx = (v.x * 0.5 + 0.5) * W;
      const sy = (-v.y * 0.5 + 0.5) * H;
      // Keep a label only while its actual light is on screen and not hidden behind the panel.
      const inView = sx > 6 && sx < usableW - 6 && sy > 4 && sy < H - 4;
      const youMul = n.kind === 'you' ? this.youProgress : 1;
      const priority = selected === n.id ? 0 : n.kind === 'core' ? 1 : hoverId === n.id ? 2 : n.kind === 'hub' ? 3 : n.kind === 'you' ? 6 : 4;
      items.push({ n, el, obj, sx, sy, inView, youMul, priority });
    }
    items.sort((a, b) => a.priority - b.priority);

    const placed = [];
    for (const it of items) {
      const sz = this.labelSizes.get(it.n.id) || { w: 90, h: 25 };
      const w = sz.w;
      const h = sz.h;
      const candidates = [
        [15, -h / 2],
        [-w - 15, -h / 2],
        [-w / 2, -h - 13],
        [-w / 2, 13],
        [10, -h - 9],
        [10, 10],
        [-w - 12, -h - 9],
        [-w - 12, 10]
      ];
      let chosen = null;
      for (const [ox, oy] of candidates) {
        let x = it.sx + ox;
        let y = it.sy + oy;
        // keep inside the safe frame
        x = clamp(x, leftPad, Math.max(leftPad, maxX - w));
        y = clamp(y, topPad, Math.max(topPad, maxY - h));
        const box = { x, y, w, h };
        let hit = false;
        for (const p of placed) {
          if (box.x < p.x + p.w + 6 && box.x + box.w + 6 > p.x && box.y < p.y + p.h + 5 && box.y + box.h + 5 > p.y) {
            hit = true;
            break;
          }
        }
        if (!hit) {
          chosen = box;
          break;
        }
      }
      if (!chosen) {
        const x = clamp(it.sx + 15, leftPad, Math.max(leftPad, maxX - w));
        const y = clamp(it.sy - h / 2, topPad, Math.max(topPad, maxY - h));
        chosen = { x, y, w, h };
      }
      placed.push(chosen);
      const hiddenByPanel = this.panelOpen && !mobile && chosen.x + w > W - rightPad + 18;
      const shown = it.inView && !hiddenByPanel && it.youMul > 0.03;
      it.obj.labelTargetOpacity = shown ? (it.youMul < 1 ? clamp(it.youMul * 1.15, 0, 1) : 1) : 0;
      it.obj.labelX = chosen.x;
      it.obj.labelY = chosen.y;
    }

    const k = 1 - Math.exp(-10 * dt);
    for (const it of items) {
      const o = it.obj;
      const el = it.el;
      const target = (o.labelTargetOpacity ?? 0) * this.mapOpacity;
      o.labelVis = o.labelVis === undefined ? target : o.labelVis + (target - o.labelVis) * k;
      if (o.labelX === undefined) o.labelX = it.sx;
      if (o.labelY === undefined) o.labelY = it.sy;
      o.labelDrawX = o.labelDrawX === undefined ? o.labelX : o.labelDrawX + (o.labelX - o.labelDrawX) * (1 - Math.exp(-12 * dt));
      o.labelDrawY = o.labelDrawY === undefined ? o.labelY : o.labelDrawY + (o.labelY - o.labelDrawY) * (1 - Math.exp(-12 * dt));
      el.style.opacity = o.labelVis.toFixed(3);
      el.style.transform = `translate3d(${o.labelDrawX.toFixed(1)}px, ${o.labelDrawY.toFixed(1)}px, 0)`;
      el.style.pointerEvents = o.labelVis > 0.35 && this.mapOpacity > 0.6 && !this.labelsHidden && this.interactive ? 'auto' : 'none';
    }
  }
}
