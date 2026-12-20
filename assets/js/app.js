/*
 * Sri Mokshith Sai — app orchestration.
 * Handles the gate, the voice-led intro timeline, the constellation UI,
 * Explore, project panels and the audio bed.
 */
import { Universe } from './scene.js';
import { projectArt } from './scenes.js';

const CFG = window.PORTFOLIO;
if (!CFG) throw new Error('content.js is missing or failed to load.');

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
const isSmallScreen = () => window.innerWidth <= 900;

const STORE_SEEN = 'sri:intro-seen';
const STORE_EXPLORED = 'sri:explored-v1';

const store = {
  get(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      /* private mode or storage disabled — carry on without memory */
    }
  }
};

function loadExplored() {
  try {
    const raw = JSON.parse(store.get(STORE_EXPLORED) || '[]');
    if (Array.isArray(raw)) return new Set(raw.filter((x) => typeof x === 'string'));
  } catch {
    /* ignore */
  }
  return new Set();
}

/* --------------------------------------------------------------------------
   DOM references
   -------------------------------------------------------------------------- */

const refs = {
  waking: $('#waking'),
  labels: $('#labels'),
  wordmark: $('#wordmark'),
  exploreBtn: $('#exploreBtn'),
  progress: $('#progress'),
  progressDots: $('#progressDots'),
  progressText: $('#progressText'),
  replayBtn: $('#replayBtn'),
  soundBtn: $('#soundBtn'),
  caption: $('#caption'),
  skipWrap: $('#skipWrap'),
  skipBtn: $('#skipBtn'),
  gate: $('#gate'),
  gateKicker: $('#gateKicker'),
  gateTitle: $('#gateTitle'),
  gateLede: $('#gateLede'),
  enterBtn: $('#enterBtn'),
  enterLabel: $('#enterLabel'),
  gateSkipBtn: $('#gateSkipBtn'),
  gateSkipLabel: $('#gateSkipLabel'),
  gateSkipNote: $('#gateSkipNote'),
  dock: $('#dock'),
  dockLine: $('#dockLine'),
  dockExplore: $('#dockExplore'),
  noglNote: $('#noglNote'),
  panel: $('#panel'),
  panelClose: $('#panelClose'),
  panelScroll: $('#panelScroll'),
  panelContent: $('#panelContent'),
  explore: $('#explore'),
  thread: $('#thread'),
  exploreDetail: $('#exploreDetail'),
  exploreDetailInner: $('#exploreDetailInner'),
  exploreMail: $('#exploreMail'),
  exploreReplay: $('#exploreReplay'),
  contactModal: $('#contactModal'),
  contactClose: $('#contactClose'),
  contactGmail: $('#contactGmail'),
  contactCopy: $('#contactCopy'),
  contactEmail: $('#contactEmail'),
  contactSubject: $('#contactSubject'),
  contactStatus: $('#contactStatus'),
  lightbox: $('#lightbox'),
  lightboxImg: $('#lightboxImg'),
  lightboxClose: $('#lightboxClose'),
  toast: $('#toast'),
  h1: $('h1')
};

/* --------------------------------------------------------------------------
   Hydrate static copy from content.js
   -------------------------------------------------------------------------- */

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function gmailComposeUrl(subject) {
  const params = new URLSearchParams({ view: 'cm', fs: '1', to: CFG.owner.email });
  if (subject) params.set('su', subject);
  return `https://mail.google.com/mail/?${params.toString()}`;
}

function contactAction(label, subject = '', extra = {}) {
  return { label, contact: true, subject, ...extra };
}

function hydrate() {
  const owner = CFG.owner;
  const gate = CFG.gate;
  const gateLead = gate.lede;

  document.title = `${owner.name} — Step into my world`;
  const metaDesc = $('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', owner.bio);
  if (refs.h1) refs.h1.textContent = `${owner.name} — ${owner.role} and ${owner.discipline}. Step into my world and explore my projects.`;

  refs.wordmark.textContent = owner.wordmark;
  refs.gateKicker.textContent = gate.kicker;
  refs.gateTitle.textContent = gate.title;
  refs.gateLede.textContent = gateLead;
  refs.enterLabel.textContent = gate.enter;
  refs.gateSkipLabel.textContent = gate.skip;
  refs.gateSkipNote.textContent = gate.skipNote;
  refs.dockLine.textContent = 'Click any light to step inside.';
  refs.exploreMail.textContent = owner.email;
  refs.contactEmail.textContent = owner.email;
  refs.dock.className = 'dock';

  // if the welcome copy in the HTML differs from content.js, keep content.js as source of truth
  const gateFoot = $('.gate-foot');
  if (gateFoot) gateFoot.textContent = gate.foot || 'Best with sound on · headphone friendly';
}

/* --------------------------------------------------------------------------
   Node model and details
   -------------------------------------------------------------------------- */

const WIRE_BY_ART = { todo: 'tetra', collage: 'octa', hands: 'icosa', stego: 'dodeca', subs: 'box', air: 'torus' };

function buildModel() {
  const owner = CFG.owner;
  const positions = CFG.positions;
  const nodes = [
    {
      id: 'sri',
      label: owner.name,
      kind: 'core',
      wire: null,
      pos: positions.sri
    },
    {
      id: 'work',
      label: CFG.hubs.work.label,
      kind: 'hub',
      wire: 'icosa',
      pos: positions.work
    },
    {
      id: 'websites',
      label: CFG.hubs.websites.label,
      kind: 'hub',
      wire: 'octa',
      pos: positions.websites
    },
    ...CFG.projects.map((p) => ({
      id: p.id,
      label: p.label,
      kind: 'project',
      wire: WIRE_BY_ART[p.art] || 'octa',
      pos: p.pos
    })),
    {
      id: 'you',
      label: CFG.you.label,
      kind: 'you',
      wire: null,
      pos: positions.you
    }
  ];

  const edges = [
    { a: 'sri', b: 'you', accent: true, bend: -0.19 },
    { a: 'sri', b: 'work', bend: 0.06 },
    { a: 'sri', b: 'websites', bend: -0.075 },
    ...CFG.projects.map((p, i) => ({
      a: 'work',
      b: p.id,
      bend: [0.055, -0.075, 0.085, -0.06, -0.05, 0.06][i % 6]
    }))
  ];

  return { nodes, edges };
}

const MODEL = buildModel();
const PROJECTS = CFG.projects;

function normalizeImages(project) {
  const raw = Array.isArray(project.images) ? project.images : [];
  return raw
    .map((item) => {
      if (typeof item === 'string') return { src: item, alt: project.label };
      if (item && item.src) return { src: item.src, alt: item.alt || project.label };
      return null;
    })
    .filter(Boolean);
}

function projectNodeInfo(project, index) {
  return {
    id: project.id,
    label: project.label || project.title,
    kind: 'project',
    eyebrow: `${project.eyebrow || 'Project'} · ${project.status || 'Built'}`,
    title: project.title,
    words: project.tagline,
    tags: Array.isArray(project.tags) ? project.tags : [],
    images: normalizeImages(project),
    art: project.art || 'todo',
    more: project.description,
    note: project.note,
    link: project.link,
    index,
    next: PROJECTS.length > 1 ? PROJECTS[(index + 1) % PROJECTS.length] : null,
    actions: buildProjectActions(project)
  };
}

function buildProjectActions(project) {
  const actions = [];
  const subject = `Let's talk about ${project.title}`;
  if (project.link) {
    actions.push({ label: 'Open project', href: project.link, solid: true, external: true });
    actions.push(contactAction('Talk to me', subject, { line: true }));
  } else {
    actions.push(contactAction('Talk to me', subject, { solid: true }));
  }
  return actions;
}

function nodeInfo(id) {
  if (id === 'sri') {
    return {
      id: 'sri',
      kind: 'core',
      eyebrow: `${CFG.owner.role} · ${CFG.owner.discipline}`,
      title: CFG.owner.name,
      words: 'I turn everyday ideas into things you can click, play, and actually use.',
      tags: [],
      images: [],
      art: null,
      more: "I'm a student and web developer. Every light in this constellation is something I've built: a photo collage, a hand-gesture arcade, a to-do list, an image steganography tool, a subscription manager and an air-drawing canvas. Six projects, six sparks — and this is only the beginning.",
      actions: [
        { label: 'See my work', goto: 'work', solid: true },
        contactAction('Email me', '', { line: true })
      ]
    };
  }
  if (id === 'work') {
    return {
      id: 'work',
      kind: 'hub',
      eyebrow: 'Selected work',
      title: CFG.hubs.work.title,
      words: CFG.hubs.work.words,
      tags: [],
      images: [],
      art: null,
      more: CFG.hubs.work.more,
      listLabel: 'Lights in here',
      list: PROJECTS.map((p, i) => ({ id: p.id, label: p.label, index: i })),
      actions: [contactAction('Email me', '', { line: true })]
    };
  }
  if (id === 'websites') {
    return {
      id: 'websites',
      kind: 'hub',
      eyebrow: 'What I build',
      title: CFG.hubs.websites.title,
      words: CFG.hubs.websites.words,
      tags: ['Websites', 'Web apps', 'Browser games'],
      images: [],
      art: null,
      more: CFG.hubs.websites.more,
      listLabel: 'Built for the web',
      list: PROJECTS.map((p, i) => ({ id: p.id, label: p.label, index: i })),
      actions: [contactAction('Email me', '', { line: true })]
    };
  }
  if (id === 'you') {
    return {
      id: 'you',
      kind: 'you',
      eyebrow: 'The next light',
      title: CFG.you.title,
      words: CFG.you.words,
      tags: [],
      images: [],
      art: null,
      more: CFG.you.more,
      actions: [
        contactAction(CFG.you.cta || "Let's talk", "Let's build something together", { solid: true }),
        { label: 'Back to work', goto: 'work', line: true }
      ]
    };
  }
  const idx = PROJECTS.findIndex((p) => p.id === id);
  if (idx >= 0) return projectNodeInfo(PROJECTS[idx], idx);
  return null;
}

function renderActions(actions) {
  if (!actions || !actions.length) return '';
  const html = actions
    .map((a) => {
      const cls = 'pill ' + (a.solid ? 'pill-solid' : 'pill-line');
      if (a.href) {
        const ext = a.external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a class="${cls}" href="${esc(a.href)}"${ext}>${esc(a.label)}${a.external ? ' <span aria-hidden="true">↗</span>' : ''}</a>`;
      }
      if (a.contact) {
        return `<button class="${cls}" type="button" data-contact data-contact-subject="${esc(a.subject || '')}">${esc(a.label)}</button>`;
      }
      if (a.goto) return `<button class="${cls}" type="button" data-goto="${esc(a.goto)}">${esc(a.label)}</button>`;
      if (a.close) return `<button class="${cls}" type="button" data-close-panel>${esc(a.label)}</button>`;
      return '';
    })
    .join('');
  return `<div class="detail-actions">${html}</div>`;
}

function renderGallery(images) {
  if (!images.length) return '';
  return (
    '<div class="detail-gallery">' +
    images
      .map(
        (im, i) =>
          `<button class="gitem" type="button" data-src="${esc(im.src)}" data-alt="${esc(im.alt)}" aria-label="Open image ${i + 1}: ${esc(im.alt)}"><img src="${esc(im.src)}" alt="${esc(im.alt)}" loading="lazy" decoding="async"></button>`
      )
      .join('') +
    '</div>'
  );
}

function renderDetail(id, mode = 'panel') {
  const info = nodeInfo(id);
  if (!info) return '';

  let html = '';
  html += `<p class="detail-eyebrow${info.kind === 'you' ? ' you' : ''}">${esc(info.eyebrow)}</p>`;
  html += `<h2 class="detail-title">${esc(info.title)}</h2>`;
  html += `<p class="detail-words">${esc(info.words)}</p>`;

  if (info.tags && info.tags.length) {
    html += '<div class="detail-tags">' + info.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('') + '</div>';
  }

  if (info.images && info.images.length) {
    html += renderGallery(info.images);
  } else if (info.art) {
    html += `<div class="detail-art">${projectArt(info.art)}</div>`;
  }

  if (info.more) html += `<p class="detail-more">${esc(info.more)}</p>`;

  if (info.list && info.list.length) {
    const attr = mode === 'explore' ? 'data-preview' : 'data-goto';
    const rows = info.list
      .map(
        (item) =>
          `<button type="button" class="list-row" ${attr}="${esc(item.id)}"><span class="idx">${String(item.index + 1).padStart(2, '0')}</span><span class="lbl">${esc(item.label)}</span><span class="arr" aria-hidden="true">→</span></button>`
      )
      .join('');
    html += `<p class="detail-section-label">${esc(info.listLabel || 'In here')}</p><div class="detail-list">${rows}</div>`;
  }

  if (mode === 'explore') {
    // The overlay gives every light one job: fly there.
    let actions = `<button class="pill pill-solid" type="button" data-fly="${esc(info.id)}">Fly to it <span aria-hidden="true">→</span></button>`;
    if (info.kind === 'project' && info.link) {
      actions += `<a class="pill pill-line" href="${esc(info.link)}" target="_blank" rel="noopener noreferrer">Open project <span aria-hidden="true">↗</span></a>`;
    }
    if (info.kind === 'core' || info.kind === 'you') {
      actions += `<button class="pill pill-line" type="button" data-contact>Email me</button>`;
    }
    html += `<div class="detail-actions">${actions}</div>`;
  } else {
    if (info.note) html += `<p class="detail-note">${esc(info.note)}</p>`;
    html += renderActions(info.actions);
    if (info.kind === 'project' && info.next) {
      html += `<div class="detail-next"><span>Project ${info.index + 1} of ${PROJECTS.length}</span><button class="next-btn" type="button" data-goto="${esc(info.next.id)}">Next: ${esc(info.next.label)} <i aria-hidden="true">→</i></button></div>`;
    }
  }
  return html;
}

/* --------------------------------------------------------------------------
   State + audio
   -------------------------------------------------------------------------- */

const state = {
  stage: 'loading', // loading | gate | intro | main
  gl: false,
  selectedId: null,
  panelOpen: false,
  exploreOpen: false,
  explorePreview: null,
  dockDismissed: false,
  seenProjects: loadExplored(),
  audioOn: false,
  ambientStarted: false,
  musicStarted: false,
  musicTarget: 0,
  voiceStarted: false,
  intro: {
    active: false,
    armedAt: 0,
    clockStart: 0,
    clockRunning: false,
    viaAudio: false,
    cue: {},
    captionIdx: -2,
    reveal: false,
    you: false,
    endedAt: null
  }
};

let U = null;

const voice = new Audio();
voice.preload = 'auto';
voice.src = CFG.intro.voice;
voice.muted = true;

const music = new Audio();
music.preload = 'auto';
music.src = CFG.intro.music;
music.loop = true;
music.muted = true;

const MUSIC_INTRO = clamp(CFG.intro.musicVolumeIntro ?? 0.6, 0, 1);
const MUSIC_MAIN = clamp(CFG.intro.musicVolumeMain ?? 0.4, 0, 1);
const INTRO_TOTAL = CFG.intro.totalTime || 28.35;

// word-level cues, aligned to the supplied recording
const SCENE_CUES = [
  { id: 'sparks', at: 8.30, opts: { dur: 1.55, delaySpan: 0.32, swirl: 0.66, drift: 0.03 } },
  { id: 'todo', at: 11.36, opts: { dur: 1.14, delaySpan: 0.28, swirl: 0.48, drift: 0.022 } },
  { id: 'collage', at: 13.20, opts: { dur: 1.14, delaySpan: 0.28, swirl: 0.48, drift: 0.022 } },
  { id: 'hands', at: 15.02, opts: { dur: 1.22, delaySpan: 0.28, swirl: 0.5, drift: 0.028 } }
];
const REVEAL_AT = 19.55;
const YOU_AT = 22.88;

function updateSoundBtn() {
  refs.soundBtn.classList.toggle('is-muted', !state.audioOn);
  refs.soundBtn.setAttribute('aria-pressed', String(state.audioOn));
  refs.soundBtn.setAttribute('aria-label', state.audioOn ? 'Mute sound' : 'Turn sound on');
  refs.soundBtn.title = state.audioOn ? 'Mute sound' : 'Turn sound on';
}

function startAmbient() {
  if (state.ambientStarted) return;
  state.ambientStarted = true;
  state.musicStarted = true;
  music.loop = true;
  try {
    music.currentTime = 0;
  } catch {
    /* ignore */
  }
  music.muted = !state.audioOn;
  if (state.audioOn) {
    music.volume = 0;
    state.musicTarget = MUSIC_MAIN;
    const p = music.play();
    if (p && p.catch) p.catch(() => {});
  }
}

function toggleSound() {
  if (!state.audioOn) {
    state.audioOn = true;
    if (state.stage === 'intro') {
      voice.muted = false;
      const vp = voice.paused ? null : voice.play();
      if (vp && vp.catch) vp.catch(() => {});
    }
    if (state.ambientStarted) {
      music.muted = false;
      state.musicTarget = state.stage === 'intro' ? MUSIC_INTRO : MUSIC_MAIN;
      if (music.paused) {
        const mp = music.play();
        if (mp && mp.catch) mp.catch(() => {});
        music.volume = state.stage === 'intro' ? MUSIC_INTRO : MUSIC_MAIN;
      }
    } else if (state.stage === 'main') {
      startAmbient();
    }
  } else {
    state.audioOn = false;
    voice.muted = true;
    music.muted = true;
  }
  updateSoundBtn();
}

voice.addEventListener('playing', () => {
  if (state.stage === 'intro' && state.intro.active) {
    if (!state.intro.viaAudio) {
      state.intro.viaAudio = true;
      state.intro.clockRunning = true;
      state.intro.clockStart = performance.now();
    }
  }
});
voice.addEventListener('ended', () => {
  if (state.stage === 'intro' && state.intro.active && state.intro.endedAt === null) {
    state.intro.endedAt = performance.now();
  }
});
voice.addEventListener('error', () => {
  // timeline continues on the visual clock if audio cannot load
  state.intro.viaAudio = false;
});

/* --------------------------------------------------------------------------
   Intro timeline
   -------------------------------------------------------------------------- */

function introTime(now) {
  const i = state.intro;
  if (i.viaAudio && !voice.paused && !voice.ended) return voice.currentTime;
  if (i.clockRunning) return (now - i.clockStart) / 1000;
  return 0;
}

function startIntroAudio() {
  voice.pause();
  try {
    voice.currentTime = 0;
  } catch {
    /* ignore */
  }
  voice.muted = !state.audioOn;
  voice.volume = clamp(CFG.intro.voiceVolume ?? 1, 0, 1);

  music.pause();
  try {
    music.currentTime = 0;
  } catch {
    /* ignore */
  }
  music.loop = true;
  music.muted = !state.audioOn;
  music.volume = state.audioOn ? MUSIC_INTRO : 0;

  state.ambientStarted = true;
  state.musicStarted = true;
  state.voiceStarted = true;
  state.musicTarget = state.audioOn ? MUSIC_INTRO : 0;

  if (state.audioOn) {
    const pv = voice.play();
    if (pv && pv.catch) pv.catch(() => {});
    const pm = music.play();
    if (pm && pm.catch) pm.catch(() => {});
  }
}

function setCaption(index) {
  const caps = CFG.intro.captions || [];
  const i = state.intro;
  if (index === i.captionIdx) return;
  i.captionIdx = index;
  if (index >= 0 && caps[index]) {
    refs.caption.textContent = caps[index].text;
    // restart the little rise animation for a new line
    refs.caption.classList.add('on');
  }
}

function updateIntroTimeline(now) {
  const i = state.intro;
  if (!i.active) return;

  // If audio is slow or blocked, start the visual clock anyway so the story never stalls.
  if (!i.clockRunning && now - i.armedAt > 900) {
    i.clockRunning = true;
    i.clockStart = now;
  }
  const t = introTime(now);

  for (const cue of SCENE_CUES) {
    if (!i.cue[cue.id] && t >= cue.at) {
      i.cue[cue.id] = true;
      if (state.gl && U) U.setIntroScene(cue.id, cue.opts);
    }
  }

  if (!i.reveal && t >= REVEAL_AT) {
    i.reveal = true;
    if (state.gl && U) {
      U.revealMap();
      U.setInteractive(false);
    }
    refs.skipWrap.hidden = true;
  }

  if (!i.you && t >= YOU_AT) {
    i.you = true;
    if (state.gl && U) U.revealYou();
  }

  // Captions
  const caps = CFG.intro.captions || [];
  let activeIdx = -1;
  let nextStart = Infinity;
  for (let k = 0; k < caps.length; k++) {
    const c = caps[k];
    if (t >= c.start && t < c.end) activeIdx = k;
    if (c.start > t && c.start < nextStart) nextStart = c.start;
  }
  if (activeIdx >= 0) {
    setCaption(activeIdx);
    refs.caption.classList.add('on');
  } else if (nextStart - t > 0.26) {
    refs.caption.classList.remove('on');
    if (t > (caps.length ? caps[caps.length - 1].end + 0.4 : 0) || t < 0.01) {
      i.captionIdx = -2;
    }
  }

  // Ending: voice ended, or fallback clock ran past the end
  const endedByVoice = i.endedAt !== null && now - i.endedAt > 900;
  const endedByClock = i.endedAt === null && i.clockRunning && t >= INTRO_TOTAL + 0.3;
  if (endedByVoice || endedByClock) {
    finishIntro();
  }
}

function persistIntroSeen() {
  store.set(STORE_SEEN, '1');
}

function hideGate(immediate = false) {
  if (refs.gate.hidden) return;
  if (immediate) {
    refs.gate.hidden = true;
    refs.gate.classList.remove('leaving');
    return;
  }
  refs.gate.classList.add('leaving');
  window.setTimeout(() => {
    if (refs.gate.classList.contains('leaving')) refs.gate.hidden = true;
  }, 900);
}

function enterGate() {
  state.stage = 'gate';
  document.body.classList.remove('state-intro', 'state-main');
  document.body.classList.add('state-gate');
  if (state.gl && U) U.showGate();
  refs.gate.hidden = false;
  refs.gate.classList.remove('leaving');
  refs.exploreBtn.hidden = true;
  refs.progress.hidden = true;
  refs.replayBtn.hidden = true;
  refs.soundBtn.hidden = true;
  refs.skipWrap.hidden = true;
  refs.caption.classList.remove('on');
  refs.dock.classList.remove('on');
  refs.dock.hidden = true;
  closePanel({ silent: true });
  if (state.exploreOpen) forceCloseExplore();
}

function beginIntro({ replay = false } = {}) {
  // Reset any open UI first.
  if (state.exploreOpen) forceCloseExplore();
  if (state.panelOpen) closePanel({ silent: true });
  hideDock(true);

  state.stage = 'intro';
  document.body.classList.remove('state-gate', 'state-main');
  document.body.classList.add('state-intro');

  const i = state.intro;
  i.active = true;
  i.armedAt = performance.now();
  i.clockStart = 0;
  i.clockRunning = false;
  i.viaAudio = false;
  i.cue = {};
  i.captionIdx = -2;
  i.reveal = false;
  i.you = false;
  i.endedAt = null;

  state.selectedId = null;
  state.audioOn = true;
  state.dockDismissed = false;
  updateSoundBtn();

  refs.gate.hidden = true;
  refs.progress.hidden = true;
  refs.replayBtn.hidden = true;
  refs.exploreBtn.hidden = true;
  refs.soundBtn.hidden = false;
  refs.skipWrap.hidden = false;
  refs.caption.classList.remove('on');
  refs.caption.textContent = '';
  refs.dock.classList.remove('on');
  refs.dock.hidden = true;

  if (state.gl && U) {
    if (replay) U.resetForIntro();
    else U.startIntro();
  }
  startIntroAudio();
}

function enterMainDirect({ openExplore = false, silent = false } = {}) {
  state.stage = 'main';
  document.body.classList.remove('state-gate', 'state-intro');
  document.body.classList.add('state-main');

  if (state.gl && U) U.showMainDirect();
  else document.body.classList.add('no-webgl');

  state.audioOn = false;
  state.ambientStarted = false;
  state.musicStarted = false;
  state.musicTarget = 0;
  music.pause();
  music.muted = true;
  try {
    music.currentTime = 0;
  } catch {
    /* ignore */
  }
  voice.muted = true;
  voice.pause();

  refs.gate.hidden = true;
  refs.gate.classList.remove('leaving');
  refs.caption.classList.remove('on');
  refs.skipWrap.hidden = true;
  refs.dock.classList.remove('on');

  showMainUI({ afterIntro: false, openExplore: !state.gl || openExplore, silent });
}

function showMainUI({ afterIntro = false, openExplore = false, silent = false } = {}) {
  state.stage = 'main';
  document.body.classList.remove('state-gate', 'state-intro');
  document.body.classList.add('state-main');
  refs.soundBtn.hidden = false;
  refs.exploreBtn.hidden = false;
  refs.progress.hidden = false;
  refs.replayBtn.hidden = false;
  refs.skipWrap.hidden = true;
  updateSoundBtn();
  renderProgress();
  state.musicTarget = state.audioOn ? MUSIC_MAIN : 0;

  if (openExplore) {
    window.setTimeout(() => openExploreView('sri'), 250);
    return;
  }
  if (!state.dockDismissed) {
    window.setTimeout(() => {
      if (state.stage === 'main' && !state.dockDismissed && !state.panelOpen && !state.exploreOpen) showDock();
    }, afterIntro ? 700 : 350);
  }
  if (!silent) {
    // nothing else — the map speaks for itself
  }
}

function finishIntro() {
  const i = state.intro;
  if (!i.active) return;
  i.active = false;
  refs.caption.classList.remove('on');
  refs.skipWrap.hidden = true;
  voice.muted = true;
  voice.pause();
  persistIntroSeen();

  if (state.gl && U) U.finishIntro();
  else document.body.classList.add('no-webgl');

  showMainUI({ afterIntro: true, openExplore: !state.gl });
}

function skipIntro() {
  if (state.stage !== 'intro') return;
  const i = state.intro;
  if (!i.active) return;
  i.active = false;
  i.captionIdx = -2;
  refs.caption.classList.remove('on');
  refs.skipWrap.hidden = true;
  voice.pause();
  persistIntroSeen();

  // The low-fi bed keeps going under the map at its quieter level.
  if (state.audioOn) {
    state.musicTarget = MUSIC_MAIN;
    music.muted = false;
    if (music.paused && state.ambientStarted) {
      const p = music.play();
      if (p && p.catch) p.catch(() => {});
    }
  } else {
    state.musicTarget = 0;
  }
  updateSoundBtn();

  if (state.gl && U) U.showMainDirect();
  else document.body.classList.add('no-webgl');
  showMainUI({ afterIntro: true, openExplore: !state.gl });
}

function skipGate() {
  if (state.stage !== 'gate') return;
  hideGate();
  persistIntroSeen();
  state.audioOn = true;
  state.musicTarget = MUSIC_MAIN;
  voice.muted = true;
  startAmbient();
  updateSoundBtn();
  if (state.gl && U) U.showMainDirect();
  else document.body.classList.add('no-webgl');
  showMainUI({ afterIntro: true, openExplore: !state.gl });
}

function replayIntro() {
  if (state.stage === 'intro' || state.stage === 'gate') return;
  beginIntro({ replay: true });
}

/* --------------------------------------------------------------------------
   Progress, dock and panel
   -------------------------------------------------------------------------- */

function renderProgress() {
  const total = PROJECTS.length;
  const done = PROJECTS.filter((p) => state.seenProjects.has(p.id)).length;
  refs.progressDots.innerHTML = PROJECTS.map(
    (p, i) => `<span class="pdot${state.seenProjects.has(p.id) ? ' on' : ''}" data-dot="${i}"></span>`
  ).join('');
  refs.progressText.textContent = `${done} of ${total} explored`;
  refs.progress.setAttribute('aria-label', `${done} of ${total} projects explored`);
}

function markExplored(id) {
  const isProject = PROJECTS.some((p) => p.id === id);
  if (!isProject || state.seenProjects.has(id)) return;
  state.seenProjects.add(id);
  store.set(STORE_EXPLORED, JSON.stringify([...state.seenProjects]));
  renderProgress();
}

function showDock() {
  if (state.stage !== 'main' || state.dockDismissed || state.panelOpen || state.exploreOpen) return;
  refs.dock.hidden = false;
  requestAnimationFrame(() => refs.dock.classList.add('on'));
}

function hideDock(immediate = false) {
  refs.dock.classList.remove('on');
  if (immediate) {
    refs.dock.hidden = true;
    return;
  }
  window.setTimeout(() => {
    if (!refs.dock.classList.contains('on')) refs.dock.hidden = true;
  }, 780);
}

function dismissDock() {
  state.dockDismissed = true;
  hideDock();
}

function openNode(id, { source = 'map' } = {}) {
  if (state.stage !== 'main') return;
  const info = nodeInfo(id);
  if (!info) return;
  if (state.exploreOpen) forceCloseExplore();

  state.selectedId = id;
  state.panelOpen = true;
  dismissDock();
  markExplored(id);

  refs.panelContent.innerHTML = renderDetail(id, 'panel');
  refs.panelScroll.scrollTop = 0;
  refs.panel.hidden = false;
  refs.panel.inert = false;
  refs.panel.setAttribute('aria-hidden', 'false');
  // restart the open transition if it was already visible
  refs.panel.classList.add('open');
  document.body.classList.add('panel-open');

  if (state.gl && U) U.focusNode(id, { animate: true });

  window.setTimeout(() => {
    if (state.panelOpen) {
      try {
        refs.panel.focus({ preventScroll: true });
      } catch {
        /* ignore */
      }
    }
  }, 80);
}

function closePanel({ silent = false } = {}) {
  if (!state.panelOpen && !refs.panel.classList.contains('open')) return;
  const wasOpen = state.panelOpen;
  state.panelOpen = false;
  state.selectedId = null;
  refs.panel.classList.remove('open');
  refs.panel.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('panel-open');
  window.setTimeout(() => {
    if (!state.panelOpen) {
      refs.panel.inert = true;
      refs.panel.hidden = true;
    }
  }, 430);

  if (state.gl && U) U.overview({ animate: true });
  if (wasOpen && !silent) {
    const id = state.lastTrigger;
    if (id && typeof id.focus === 'function' && document.contains(id)) id.focus({ preventScroll: true });
  }
}

/* --------------------------------------------------------------------------
   Explore overlay
   -------------------------------------------------------------------------- */

function threadItem(id, { big = false, child = false, meta = '' } = {}) {
  const info = nodeInfo(id);
  if (!info) return '';
  return `<div class="titem${child ? ' child' : ''}" data-id="${esc(id)}">
    <i class="tlight" aria-hidden="true"></i>
    <button class="trow${big ? ' big' : ''}" type="button" data-preview="${esc(id)}">
      <span class="tlabel">${esc(info.label || info.title)}</span>${meta ? `<span class="tmeta">${esc(meta)}</span>` : ''}
    </button>
  </div>`;
}

function renderThread() {
  const projectRows = PROJECTS.map((p) => threadItem(p.id, { child: true })).join('');
  refs.thread.innerHTML =
    threadItem('sri', { big: true }) +
    threadItem('you', {}) +
    `<div class="tgroup">${threadItem('work', { big: true, meta: String(PROJECTS.length) })}<div class="tchildren">${projectRows}</div></div>` +
    threadItem('websites', { big: true });
}

function setThreadSelected(id) {
  $$('.titem', refs.thread).forEach((item) => item.classList.toggle('selected', item.dataset.id === id));
}

function previewExplore(id) {
  const info = nodeInfo(id);
  if (!info) return;
  state.explorePreview = id;
  setThreadSelected(id);
  refs.exploreDetailInner.innerHTML = renderDetail(id, 'explore');
  refs.exploreDetail.scrollTop = 0;
  refs.exploreDetail.setAttribute('aria-label', `${info.title} details`);
}

function openExploreView(previewId = 'sri') {
  if (state.stage !== 'main' || state.exploreOpen) return;
  if (state.panelOpen) closePanel({ silent: true });
  dismissDock();

  state.exploreOpen = true;
  state.explorePreview = nodeInfo(previewId) ? previewId : 'sri';
  refs.explore.inert = false;
  refs.explore.setAttribute('aria-hidden', 'false');
  refs.explore.classList.add('open');
  document.body.classList.add('exploring');
  refs.exploreBtn.textContent = 'Close ×';
  refs.exploreBtn.setAttribute('aria-expanded', 'true');
  if (state.gl && U) {
    U.setLabelsHidden(true);
    U.setInteractive(false);
  }
  previewExplore(state.explorePreview);
  // Keyboard users land at the top of the list; pointer users keep focus where they clicked.
  if (document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-preview]')) {
    return;
  }
}

function closeExplore({ flyTo = null } = {}) {
  if (!state.exploreOpen) {
    if (flyTo) openNode(flyTo);
    return;
  }
  state.exploreOpen = false;
  state.explorePreview = null;
  refs.explore.classList.remove('open');
  refs.explore.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('exploring');
  refs.exploreBtn.textContent = 'Explore';
  refs.exploreBtn.setAttribute('aria-expanded', 'false');
  if (state.gl && U) {
    U.setLabelsHidden(false);
    U.setInteractive(true);
  }
  window.setTimeout(() => {
    if (!state.exploreOpen) refs.explore.inert = true;
  }, 450);

  if (flyTo) {
    // Jump straight to the chosen light and open its panel.
    openNode(flyTo, { source: 'explore' });
  } else {
    if (state.gl && U) U.overview({ animate: true });
    refs.exploreBtn.focus({ preventScroll: true });
  }
}

function forceCloseExplore() {
  state.exploreOpen = false;
  state.explorePreview = null;
  refs.explore.classList.remove('open');
  refs.explore.setAttribute('aria-hidden', 'true');
  refs.explore.inert = true;
  document.body.classList.remove('exploring');
  refs.exploreBtn.textContent = 'Explore';
  refs.exploreBtn.setAttribute('aria-expanded', 'false');
  if (state.gl && U) {
    U.setLabelsHidden(false);
    U.setInteractive(true);
  }
}

/* --------------------------------------------------------------------------
   Lightbox
   -------------------------------------------------------------------------- */

const lightboxState = { images: [], index: 0 };

function openLightbox(images, index = 0) {
  if (!images || !images.length) return;
  lightboxState.images = images;
  lightboxState.index = clamp(index, 0, images.length - 1);
  refs.lightboxImg.src = images[lightboxState.index].src;
  refs.lightboxImg.alt = images[lightboxState.index].alt || '';
  refs.lightbox.hidden = false;
  refs.lightboxClose.focus({ preventScroll: true });
}

function closeLightbox() {
  refs.lightbox.hidden = true;
  refs.lightboxImg.removeAttribute('src');
  refs.lightboxImg.alt = '';
}

function stepLightbox(dir) {
  const { images } = lightboxState;
  if (!images.length) return;
  lightboxState.index = (lightboxState.index + dir + images.length) % images.length;
  refs.lightboxImg.src = images[lightboxState.index].src;
  refs.lightboxImg.alt = images[lightboxState.index].alt || '';
}

/* --------------------------------------------------------------------------
   Contact dialog
   -------------------------------------------------------------------------- */

let contactReturnFocus = null;
let contactCopyTimer = 0;

function openContact({ subject = '' } = {}) {
  contactReturnFocus = document.activeElement && document.activeElement.focus ? document.activeElement : null;
  window.clearTimeout(contactCopyTimer);
  refs.contactGmail.href = gmailComposeUrl(subject);
  refs.contactCopy.textContent = 'Copy address';
  refs.contactStatus.textContent = '';
  if (subject) {
    refs.contactSubject.textContent = `Subject: ${subject}`;
    refs.contactSubject.hidden = false;
  } else {
    refs.contactSubject.textContent = '';
    refs.contactSubject.hidden = true;
  }
  refs.contactModal.hidden = false;
  refs.contactGmail.focus({ preventScroll: true });
}

function closeContact() {
  if (refs.contactModal.hidden) return;
  window.clearTimeout(contactCopyTimer);
  refs.contactModal.hidden = true;
  refs.contactStatus.textContent = '';
  if (contactReturnFocus) contactReturnFocus.focus({ preventScroll: true });
  contactReturnFocus = null;
}

async function copyContactEmail() {
  const email = CFG.owner.email;
  let copied = false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(email);
      copied = true;
    }
  } catch {
    copied = false;
  }
  if (!copied) {
    const field = document.createElement('textarea');
    field.value = email;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.top = '-1000px';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    field.remove();
  }
  refs.contactStatus.textContent = copied
    ? 'Email address copied.'
    : `Couldn't copy automatically — select ${email} above and copy it.`;
  if (copied) {
    refs.contactCopy.textContent = 'Copied ✓';
    contactCopyTimer = window.setTimeout(() => {
      if (!refs.contactModal.hidden) refs.contactCopy.textContent = 'Copy address';
    }, 1800);
  }
}

/* --------------------------------------------------------------------------
   Event wiring
   -------------------------------------------------------------------------- */

function onPanelClick(e) {
  const contact = e.target.closest('[data-contact]');
  if (contact) {
    openContact({ subject: contact.dataset.contactSubject || '' });
    return;
  }
  const goto = e.target.closest('[data-goto]');
  if (goto) {
    openNode(goto.dataset.goto, { source: 'panel' });
    return;
  }
  const closer = e.target.closest('[data-close-panel]');
  if (closer) {
    closePanel();
    return;
  }
  handleGalleryClick(e);
}

function onExploreDetailClick(e) {
  const contact = e.target.closest('[data-contact]');
  if (contact) {
    openContact({ subject: contact.dataset.contactSubject || '' });
    return;
  }
  const preview = e.target.closest('[data-preview]');
  if (preview) {
    previewExplore(preview.dataset.preview);
    return;
  }
  const fly = e.target.closest('[data-fly]');
  if (fly) {
    closeExplore({ flyTo: fly.dataset.fly });
    return;
  }
  handleGalleryClick(e);
}

function handleGalleryClick(e) {
  const btn = e.target.closest('.gitem');
  if (!btn) return;
  const wrap = btn.closest('.detail-gallery');
  if (!wrap) return;
  const btns = $$('.gitem', wrap);
  const images = btns.map((b) => ({ src: b.dataset.src, alt: b.dataset.alt || '' }));
  openLightbox(images, btns.indexOf(btn));
}

function onThreadClick(e) {
  const row = e.target.closest('[data-preview]');
  if (!row) return;
  const id = row.dataset.preview;
  if (isSmallScreen()) {
    closeExplore({ flyTo: id });
  } else {
    previewExplore(id);
  }
}

function bindUI() {
  refs.enterBtn.addEventListener('click', () => {
    hideGate();
    beginIntro({ replay: false });
  });
  refs.gateSkipBtn.addEventListener('click', () => {
    skipGate();
  });
  refs.skipBtn.addEventListener('click', () => skipIntro());
  refs.replayBtn.addEventListener('click', () => replayIntro());
  refs.soundBtn.addEventListener('click', () => toggleSound());
  refs.exploreBtn.addEventListener('click', () => {
    if (state.exploreOpen) closeExplore();
    else if (state.stage === 'main') openExploreView(state.selectedId || 'sri');
  });
  refs.wordmark.addEventListener('click', (e) => {
    e.preventDefault();
    if (state.stage !== 'main') return;
    if (state.exploreOpen) closeExplore();
    if (state.panelOpen) closePanel({ silent: true });
    if (state.gl && U) U.overview({ animate: true });
  });
  refs.dockExplore.addEventListener('click', () => {
    if (state.stage === 'main') openExploreView(state.selectedId || 'sri');
  });

  refs.panelClose.addEventListener('click', () => closePanel());
  refs.panelContent.addEventListener('click', onPanelClick);
  refs.exploreDetailInner.addEventListener('click', onExploreDetailClick);
  refs.thread.addEventListener('click', onThreadClick);
  $$('[data-explore-close]').forEach((el) => el.addEventListener('click', () => closeExplore()));
  refs.exploreReplay.addEventListener('click', () => {
    closeExplore({ flyTo: null });
    replayIntro();
  });
  refs.exploreMail.addEventListener('click', () => openContact());

  refs.contactCopy.addEventListener('click', copyContactEmail);
  $$('[data-contact-close]').forEach((el) => el.addEventListener('click', closeContact));

  refs.lightboxClose.addEventListener('click', closeLightbox);
  refs.lightbox.addEventListener('click', (e) => {
    if (e.target === refs.lightbox) closeLightbox();
  });

  window.addEventListener('keydown', (e) => {
    if (!refs.contactModal.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeContact();
      }
      return;
    }
    if (!refs.lightbox.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        stepLightbox(1);
      } else if (e.key === 'ArrowLeft') {
        stepLightbox(-1);
      }
      return;
    }
    if (e.key === 'Escape') {
      if (state.exploreOpen) {
        e.preventDefault();
        closeExplore();
      } else if (state.panelOpen) {
        e.preventDefault();
        closePanel();
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state.stage === 'main' && state.ambientStarted && !music.paused) {
        music.dataset.resume = '1';
        music.pause();
      }
    } else if (music.dataset.resume) {
      delete music.dataset.resume;
      if (state.stage === 'main' && state.audioOn && state.ambientStarted) {
        const p = music.play();
        if (p && p.catch) p.catch(() => {});
      }
    }
  });

  // Stop iOS from keeping a focused button "stuck" after touch.
  refs.panel.addEventListener('transitionend', () => {
    if (!state.panelOpen) refs.panel.inert = true;
  });
}

/* --------------------------------------------------------------------------
   Frame loop: intro captions + music level
   -------------------------------------------------------------------------- */

function frameLoop(now) {
  requestAnimationFrame(frameLoop);
  if (state.intro.active) updateIntroTimeline(now);

  if (state.musicStarted) {
    const duck = state.stage === 'main' && (state.panelOpen || state.exploreOpen) ? 0.62 : 1;
    const target = state.audioOn ? state.musicTarget * duck : 0;
    if (Math.abs(music.volume - target) > 0.002) {
      music.volume = clamp(music.volume + (target - music.volume) * 0.085, 0, 1);
    }
  }
}

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */

async function boot() {
  hydrate();
  renderThread();
  renderProgress();
  bindUI();
  refs.panel.hidden = true;
  refs.panel.inert = true;
  refs.panel.setAttribute('aria-hidden', 'true');

  // Canvas labels are interactive buttons; keep the container out of the tab order until the map is visible.
  if (window.matchMedia) {
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => {
      if (U) U.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    });
  }

  try {
    U = new Universe({
      canvas: $('#stage'),
      labelsEl: refs.labels,
      model: MODEL,
      reducedMotion,
      onNodeClick: (id) => openNode(id, { source: 'map' }),
      onHoverNode: () => {},
      onBlankClick: () => {
        if (state.panelOpen) closePanel();
      },
      onFirstDrag: () => {}
    });
    state.gl = await U.init();
  } catch (err) {
    console.error('Could not start the 3D stage:', err);
    state.gl = false;
    U = null;
  }

  if (!state.gl) {
    document.body.classList.add('no-webgl');
    refs.noglNote.hidden = false;
    if (U) {
      try {
        U.dispose?.();
      } catch {
        /* ignore */
      }
    }
    U = null;
  }

  document.body.classList.remove('is-loading');
  refs.waking.classList.add('gone');
  window.setTimeout(() => {
    refs.waking.hidden = true;
  }, 650);

  requestAnimationFrame(frameLoop);

  const forceGate = params.has('intro');
  const forceMain = params.has('main');
  const seen = store.get(STORE_SEEN) === '1';

  if (forceMain) {
    enterMainDirect({ openExplore: !state.gl });
  } else if (forceGate || !seen) {
    enterGate();
  } else {
    // Returning visitor: go straight to the constellation. Ambient can be switched on from the speaker.
    enterMainDirect({ openExplore: !state.gl });
  }
}

boot();
