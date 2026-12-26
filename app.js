'use strict';

// Release stage label is shown beside RELEASE without altering version.js format.
const RELEASE_STAGE = 'Beta';
const SCHEMA_VERSION = 1;
const langStorageKey = 'screen-check.language';
const prefsStorageKey = 'screen-check.prefs';

const MODES = Object.freeze([
  { id: 'white', hex: '#FFFFFF', rgb: 'RGB 255, 255, 255', theme: '#ffffff', tone: 'light', nameKey: 'modeWhite', tipKey: 'tipWhite' },
  { id: 'black', hex: '#000000', rgb: 'RGB 0, 0, 0', theme: '#000000', tone: 'dark', nameKey: 'modeBlack', tipKey: 'tipBlack' },
  { id: 'red', hex: '#FF0000', rgb: 'RGB 255, 0, 0', theme: '#ff0000', tone: 'dark', nameKey: 'modeRed', tipKey: 'tipRed' },
  { id: 'green', hex: '#00FF00', rgb: 'RGB 0, 255, 0', theme: '#00ff00', tone: 'light', nameKey: 'modeGreen', tipKey: 'tipGreen' },
  { id: 'blue', hex: '#0000FF', rgb: 'RGB 0, 0, 255', theme: '#0000ff', tone: 'dark', nameKey: 'modeBlue', tipKey: 'tipBlue' },
  { id: 'gray', hex: '0–255', rgb: '256 STEPS', theme: '#111111', tone: 'dark', nameKey: 'modeGray', tipKey: 'tipGray' },
  { id: 'checker', hex: '#000 / #FFF', rgb: 'ANSI', theme: '#111111', tone: 'dark', nameKey: 'modeChecker', tipKey: 'tipChecker' },
  { id: 'grid', hex: '1PX', rgb: 'GRATICULE', theme: '#000000', tone: 'dark', nameKey: 'modeGrid', tipKey: 'tipGrid' }
]);

const SUB_OPTION_DEFS = Object.freeze({
  gray: {
    key: 'grayDir',
    options: [
      { value: 'h', labelKey: 'optHoriz', fallback: 'H' },
      { value: 'v', labelKey: 'optVert', fallback: 'V' },
      { value: '50', label: '50%' },
      { value: '5', label: '5%' }
    ]
  },
  checker: {
    key: 'checkerSize',
    options: [
      { value: '8', label: '8×8' },
      { value: '16', label: '16×16' },
      { value: '1px', label: '1px' }
    ]
  },
  grid: {
    key: 'gridTone',
    options: [
      { value: 'dark', labelKey: 'optDark', fallback: 'Dark' },
      { value: 'light', labelKey: 'optLight', fallback: 'Light' }
    ]
  }
});

const el = id => document.getElementById(id);

const stage = el('stage');
const canvas = el('patternCanvas');
const ctx = canvas.getContext('2d', { alpha: false });
const rulerOverlay = el('rulerOverlay');
const hud = el('hud');
const language = el('language');
const dialog = document.querySelector('dialog');
const subOptionsBox = el('subOptions');
const toastEl = el('toast');
const errorBanner = el('errorBanner');
const wakeLockToggle = el('wakeLockToggle');
const wakeLockNote = el('wakeLockNote');
const themeMeta = document.querySelector('meta[name="theme-color"]');

const DEFAULT_PREFS = Object.freeze({
  schemaVersion: SCHEMA_VERSION,
  grayDir: 'h',
  checkerSize: '8',
  gridTone: 'dark',
  wakeLock: false
});

function loadPrefs() {
  try {
    const raw = localStorage.getItem(prefsStorageKey);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ...DEFAULT_PREFS };
    return {
      schemaVersion: SCHEMA_VERSION,
      grayDir: ['h', 'v', '50', '5'].includes(parsed.grayDir) ? parsed.grayDir : 'h',
      checkerSize: ['8', '16', '1px'].includes(parsed.checkerSize) ? parsed.checkerSize : '8',
      gridTone: parsed.gridTone === 'light' ? 'light' : 'dark',
      wakeLock: parsed.wakeLock === true
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs() {
  try {
    localStorage.setItem(prefsStorageKey, JSON.stringify(prefs));
  } catch {}
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
const prefs = loadPrefs();
let modeIndex = 0;
let hudVisible = true;
let toastTimer = null;
let wakeLockSentinel = null;
let lastPointerDown = null;
let suppressClick = false;
let hasShownHideTip = false;
let resizeRaf = 0;

// Parse optional deep-link #mode=<id> without mutating stored preferences.
function readHashMode() {
  try {
    const hash = location.hash.replace(/^#/, '');
    if (!hash) return -1;
    const params = new URLSearchParams(hash);
    const id = params.get('mode');
    if (!id) return -1;
    return MODES.findIndex(m => m.id === id);
  } catch {
    return -1;
  }
}

const initialHashIdx = readHashMode();
if (initialHashIdx >= 0) modeIndex = initialHashIdx;

// Populate version badge (RELEASE stays pure 'v001'; stage adds ' · Beta').
const versionText = RELEASE_STAGE ? `${RELEASE} · ${RELEASE_STAGE}` : RELEASE;
el('version').textContent = versionText;

language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) {
  language.add(new Option(text.name, code));
}

function activeCode() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function currentDict() {
  return messages[activeCode()] || messages.en;
}

function hideToast() {
  clearTimeout(toastTimer);
  if (!toastEl) return;
  toastEl.classList.remove('is-visible');
  if (typeof toastEl.hidePopover === 'function') {
    try {
      if (toastEl.matches(':popover-open')) toastEl.hidePopover();
    } catch {}
  }
}

function showToast(text) {
  if (!toastEl || !text) return;
  toastEl.textContent = text;
  if (typeof toastEl.showPopover === 'function') {
    try {
      if (toastEl.matches(':popover-open')) toastEl.hidePopover();
      toastEl.showPopover();
    } catch {}
  }
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 1800);
}

// Render R034 help topics safely via DOM nodes (no untrusted innerHTML).
function renderHelpTopics(t) {
  const container = el('helpTopics');
  if (!container) return;
  container.replaceChildren();
  const keys = ['topicModes', 'topicHud', 'topicInspect', 'topicPrivacy'];
  for (const key of keys) {
    const raw = t[key];
    if (!raw) continue;
    const p = document.createElement('p');
    const parts = raw.split(/\*\*([^*]+)\*\*/g);
    parts.forEach((part, idx) => {
      if (!part) return;
      if (idx % 2 === 1) {
        const strong = document.createElement('strong');
        strong.textContent = part;
        p.append(strong);
      } else {
        p.append(document.createTextNode(part));
      }
    });
    container.append(p);
  }
}

function renderSubOptions() {
  const mode = MODES[modeIndex];
  const def = SUB_OPTION_DEFS[mode.id];
  const t = currentDict();
  subOptionsBox.replaceChildren();
  if (!def) {
    subOptionsBox.hidden = true;
    return;
  }
  subOptionsBox.hidden = false;
  for (const opt of def.options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sub-opt-btn';
    const active = prefs[def.key] === opt.value;
    if (active) btn.classList.add('is-active');
    btn.setAttribute('aria-pressed', String(active));
    btn.textContent = opt.label || t[opt.labelKey] || opt.fallback;
    btn.onclick = event => {
      if (event.detail > 0) btn.blur();
      prefs[def.key] = opt.value;
      savePrefs();
      renderSubOptions();
      syncToneAndMeta();
      drawPattern();
    };
    subOptionsBox.append(btn);
  }
}

function isGrayGradient() {
  return MODES[modeIndex].id === 'gray' && (prefs.grayDir === 'h' || prefs.grayDir === 'v');
}

function syncToneAndMeta() {
  const mode = MODES[modeIndex];
  const t = currentDict();
  const effectiveTone = mode.id === 'grid' && prefs.gridTone === 'light' ? 'light' : mode.tone;
  let effectiveBg = mode.id === 'grid' && prefs.gridTone === 'light' ? '#ffffff' : mode.theme;
  if (mode.id === 'gray') {
    if (prefs.grayDir === '50') effectiveBg = '#808080';
    else if (prefs.grayDir === '5') effectiveBg = '#0d0d0d';
  }

  document.body.dataset.mode = mode.id;
  document.body.dataset.tone = effectiveTone;
  hud.dataset.tone = effectiveTone;
  stage.style.background = effectiveBg;
  if (themeMeta) themeMeta.setAttribute('content', effectiveBg);

  el('modeIndex').textContent = `${String(modeIndex + 1).padStart(2, '0')} / ${String(MODES.length).padStart(2, '0')}`;
  el('modeName').textContent = t[mode.nameKey];
  el('modeTip').textContent = t[mode.tipKey];

  let spec = `${mode.hex} · ${mode.rgb}`;
  if (mode.id === 'gray') {
    if (prefs.grayDir === '50') {
      spec = '#808080 · RGB 128, 128, 128';
    } else if (prefs.grayDir === '5') {
      spec = '#0D0D0D · RGB 13, 13, 13';
    } else {
      const dirLabel = prefs.grayDir === 'v' ? t.optVert : t.optHoriz;
      spec = `0–255 · 256 ${dirLabel}`;
    }
  } else if (mode.id === 'checker') {
    spec = `#000 / #FFF · ${prefs.checkerSize}`;
  } else if (mode.id === 'grid') {
    const pol = prefs.gridTone === 'light' ? t.optLight : t.optDark;
    spec = `1px · ${pol}`;
  }
  el('modeSpec').textContent = spec;

  rulerOverlay.hidden = !(isGrayGradient() && hudVisible);
  rulerOverlay.classList.toggle('is-vertical', prefs.grayDir === 'v');

  const railButtons = el('patternRail').querySelectorAll('.swatch-btn');
  railButtons.forEach((btn, idx) => {
    const active = idx === modeIndex;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    btn.setAttribute('aria-label', `${String(idx + 1).padStart(2, '0')} ${t[MODES[idx].nameKey]}`);
  });
}

function updateWakeLockNote() {
  const t = currentDict();
  if (!('wakeLock' in navigator)) {
    wakeLockNote.textContent = t.wakeLockUnsupported;
    wakeLockToggle.disabled = true;
    wakeLockToggle.checked = false;
    return;
  }
  wakeLockToggle.disabled = false;
  wakeLockToggle.checked = prefs.wakeLock;
  wakeLockNote.textContent = wakeLockSentinel ? t.wakeLockActive : t.wakeLockHint;
}

async function applyWakeLock(enabled) {
  if (!('wakeLock' in navigator)) {
    updateWakeLockNote();
    return;
  }
  if (!enabled) {
    if (wakeLockSentinel) {
      try { await wakeLockSentinel.release(); } catch {}
      wakeLockSentinel = null;
    }
    updateWakeLockNote();
    return;
  }
  if (document.visibilityState !== 'visible') {
    updateWakeLockNote();
    return;
  }
  try {
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    wakeLockSentinel.addEventListener('release', () => {
      wakeLockSentinel = null;
      updateWakeLockNote();
    });
  } catch {
    wakeLockSentinel = null;
    prefs.wakeLock = false;
    savePrefs();
  }
  updateWakeLockNote();
}

function translate() {
  const code = activeCode();
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';

  el('language').setAttribute('aria-label', t.language);
  el('help').setAttribute('aria-label', t.help);
  el('close').setAttribute('aria-label', t.close);
  el('hideHud').setAttribute('aria-label', t.hideHud);
  el('fullscreen').setAttribute('aria-label', document.fullscreenElement ? t.exitFullscreen : t.fullscreen);
  el('prev').setAttribute('aria-label', t.prev);
  el('next').setAttribute('aria-label', t.next);
  stage.setAttribute('aria-label', t.stageLabel);
  el('patternRail').setAttribute('aria-label', t.patternsLabel);
  el('hudBottom').setAttribute('aria-label', t.controlsLabel);

  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key] !== undefined) node.textContent = t[key];
  }

  renderHelpTopics(t);
  renderSubOptions();
  syncToneAndMeta();
  updateWakeLockNote();

  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'screen-check', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
}

function drawPattern() {
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const cssW = Math.max(1, window.innerWidth);
  const cssH = Math.max(1, window.innerHeight);
  const w = Math.max(1, Math.round(cssW * dpr));
  const h = Math.max(1, Math.round(cssH * dpr));

  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const mode = MODES[modeIndex];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;

  if (mode.id === 'white' || mode.id === 'black' || mode.id === 'red' || mode.id === 'green' || mode.id === 'blue') {
    ctx.fillStyle = mode.theme;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (mode.id === 'gray') {
    if (prefs.grayDir === '50') {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      return;
    }
    if (prefs.grayDir === '5') {
      ctx.fillStyle = '#0d0d0d';
      ctx.fillRect(0, 0, w, h);
      return;
    }
    const vertical = prefs.grayDir === 'v';
    const length = vertical ? h : w;
    for (let i = 0; i < 256; i++) {
      const start = Math.floor((i * length) / 256);
      const end = Math.floor(((i + 1) * length) / 256);
      if (end <= start) continue;
      ctx.fillStyle = `rgb(${i},${i},${i})`;
      if (vertical) ctx.fillRect(0, start, w, end - start);
      else ctx.fillRect(start, 0, end - start, h);
    }
    return;
  }

  if (mode.id === 'checker') {
    if (prefs.checkerSize === '1px') {
      const img = ctx.createImageData(w, h);
      const data = img.data;
      for (let y = 0; y < h; y++) {
        const rowOff = y * w;
        const yBit = y & 1;
        for (let x = 0; x < w; x++) {
          const val = ((x & 1) ^ yBit) === 0 ? 255 : 0;
          const p = (rowOff + x) * 4;
          data[p] = val;
          data[p + 1] = val;
          data[p + 2] = val;
          data[p + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      return;
    }
    const cols = prefs.checkerSize === '16' ? 16 : 8;
    const cell = Math.max(1, Math.floor(Math.min(w, h) / cols));
    const xCount = Math.ceil(w / cell);
    const yCount = Math.ceil(h / cell);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    for (let row = 0; row < yCount; row++) {
      for (let col = 0; col < xCount; col++) {
        if ((row + col) % 2 === 0) {
          ctx.fillRect(col * cell, row * cell, cell, cell);
        }
      }
    }
    return;
  }

  if (mode.id === 'grid') {
    const light = prefs.gridTone === 'light';
    const bg = light ? '#ffffff' : '#000000';
    const fg = light ? '#111111' : '#f2f2f2';
    const fgSub = light ? 'rgba(17,17,17,0.28)' : 'rgba(242,242,242,0.3)';
    const fgAccent = light ? 'rgba(17,17,17,0.85)' : 'rgba(255,255,255,0.92)';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Uniform square grid centered on screen
    const step = Math.max(24, Math.round(Math.min(w, h) / 12));
    const cx = Math.floor(w / 2);
    const cy = Math.floor(h / 2);

    ctx.fillStyle = fgSub;
    for (let x = cx % step; x < w; x += step) {
      ctx.fillRect(x, 0, 1, h);
    }
    for (let y = cy % step; y < h; y += step) {
      ctx.fillRect(0, y, w, 1);
    }

    // Center axis crosshair (exact 1px crisp lines)
    ctx.fillStyle = fg;
    ctx.fillRect(cx, 0, 1, h);
    ctx.fillRect(0, cy, w, 1);

    // Exact outer frame scaled with DPR to stay visible on high-DPI / rounded edges
    const borderW = Math.max(1, Math.round(dpr));
    ctx.fillStyle = fgAccent;
    ctx.fillRect(0, 0, w, borderW);
    ctx.fillRect(0, h - borderW, w, borderW);
    ctx.fillRect(0, 0, borderW, h);
    ctx.fillRect(w - borderW, 0, borderW, h);

    // Concentric aspect-ratio check circles & diagonal lines
    ctx.strokeStyle = fg;
    ctx.lineWidth = Math.max(1, Math.round(dpr));
    const rOuter = Math.max(8, Math.floor(Math.min(w, h) * 0.46));
    const rInner = Math.max(4, Math.floor(Math.min(w, h) * 0.23));
    ctx.beginPath();
    ctx.arc(cx + 0.5, cy + 0.5, rOuter, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = fgSub;
    ctx.beginPath();
    ctx.arc(cx + 0.5, cy + 0.5, rInner, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0.5, 0.5);
    ctx.lineTo(w - 0.5, h - 0.5);
    ctx.moveTo(w - 0.5, 0.5);
    ctx.lineTo(0.5, h - 0.5);
    ctx.stroke();

    // Corner brackets for 1px edge inspection
    const arm = Math.max(16, Math.round(Math.min(w, h) * 0.05));
    const inset = Math.max(6, Math.round(8 * dpr));
    ctx.fillStyle = fgAccent;
    // top-left
    ctx.fillRect(inset, inset, arm, 2);
    ctx.fillRect(inset, inset, 2, arm);
    // top-right
    ctx.fillRect(w - inset - arm, inset, arm, 2);
    ctx.fillRect(w - inset - 2, inset, 2, arm);
    // bottom-left
    ctx.fillRect(inset, h - inset - 2, arm, 2);
    ctx.fillRect(inset, h - inset - arm, 2, arm);
    // bottom-right
    ctx.fillRect(w - inset - arm, h - inset - 2, arm, 2);
    ctx.fillRect(w - inset - 2, h - inset - arm, 2, arm);
  }
}

function scheduleDraw() {
  if (resizeRaf) cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = 0;
    drawPattern();
  });
}

function setMode(nextIndex, announceWhenHidden = false) {
  const len = MODES.length;
  modeIndex = ((nextIndex % len) + len) % len;
  renderSubOptions();
  syncToneAndMeta();
  drawPattern();
  if (announceWhenHidden && !hudVisible) {
    const t = currentDict();
    showToast(`${String(modeIndex + 1).padStart(2, '0')}/${len} · ${t[MODES[modeIndex].nameKey]}`);
  }
}

function setHudVisible(visible, notifyOnHide = false) {
  hudVisible = visible;
  hud.classList.toggle('is-hidden', !visible);
  rulerOverlay.hidden = !(isGrayGradient() && visible);
  if (visible) {
    hideToast();
  } else if (notifyOnHide && !hasShownHideTip) {
    hasShownHideTip = true;
    showToast(currentDict().tapToRestore);
  }
}

function cycleSubOption() {
  const mode = MODES[modeIndex];
  const def = SUB_OPTION_DEFS[mode.id];
  if (!def) return;
  const idx = def.options.findIndex(o => o.value === prefs[def.key]);
  const next = def.options[(idx + 1) % def.options.length];
  prefs[def.key] = next.value;
  savePrefs();
  renderSubOptions();
  syncToneAndMeta();
  drawPattern();
}

async function toggleFullscreen() {
  const t = currentDict();
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else {
      showToast(t.fullscreenUnavailable);
    }
  } catch {
    showToast(t.fullscreenUnavailable);
  }
}

function syncFullscreenIcon() {
  const active = Boolean(document.fullscreenElement);
  const enter = el('fsEnterIcon');
  const exit = el('fsExitIcon');
  if (enter) enter.hidden = active;
  if (exit) exit.hidden = !active;
  const t = currentDict();
  el('fullscreen').setAttribute('aria-label', active ? t.exitFullscreen : t.fullscreen);
}

async function shareTool() {
  const t = currentDict();
  const baseUrl = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/screen-check/'
    : `${location.origin}${location.pathname}`;
  const shareUrl = `${baseUrl}#mode=${MODES[modeIndex].id}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: t.appTitle, url: shareUrl });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast(t.copiedLink);
    return;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      showToast(ok ? t.copiedLink : t.copyFailed);
    } catch {
      showToast(t.copyFailed);
    }
  }
}

// Event bindings
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

el('help').onclick = () => {
  updateWakeLockNote();
  dialog.showModal();
};

el('close').onclick = () => dialog.close();
el('hideHud').onclick = event => {
  if (event.detail > 0) event.currentTarget.blur();
  setHudVisible(false, true);
};
el('fullscreen').onclick = event => {
  if (event.detail > 0) event.currentTarget.blur();
  toggleFullscreen();
};
el('prev').onclick = event => {
  if (event.detail > 0) event.currentTarget.blur();
  setMode(modeIndex - 1, true);
};
el('next').onclick = event => {
  if (event.detail > 0) event.currentTarget.blur();
  setMode(modeIndex + 1, true);
};
el('shareBtn').onclick = shareTool;

el('reloadApp').onclick = () => {
  try {
    localStorage.removeItem(prefsStorageKey);
  } catch {}
  Object.assign(prefs, DEFAULT_PREFS);
  errorBanner.hidden = true;
  setHudVisible(true, false);
  setMode(0, false);
  location.replace(location.href.split('#')[0]);
};

wakeLockToggle.onchange = () => {
  prefs.wakeLock = wakeLockToggle.checked;
  savePrefs();
  applyWakeLock(prefs.wakeLock);
};

el('patternRail').querySelectorAll('.swatch-btn').forEach((btn, idx) => {
  btn.onclick = event => {
    if (event.detail > 0) btn.blur();
    setMode(idx, false);
  };
});

// Single-finger horizontal swipe & tap-to-toggle HUD on inspection stage
stage.addEventListener('pointerdown', event => {
  if (event.button && event.button !== 0) return;
  lastPointerDown = { x: event.clientX, y: event.clientY, id: event.pointerId };
  suppressClick = false;
});

stage.addEventListener('pointerup', event => {
  if (!lastPointerDown || lastPointerDown.id !== event.pointerId) return;
  const dx = event.clientX - lastPointerDown.x;
  const dy = event.clientY - lastPointerDown.y;
  lastPointerDown = null;
  if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
    suppressClick = true;
    const isRtl = document.documentElement.dir === 'rtl';
    const delta = dx < 0 ? 1 : -1;
    setMode(modeIndex + (isRtl ? -delta : delta), true);
  }
});

stage.addEventListener('pointercancel', () => {
  lastPointerDown = null;
});

stage.addEventListener('click', () => {
  if (suppressClick) {
    suppressClick = false;
    return;
  }
  setHudVisible(!hudVisible, true);
});

document.addEventListener('fullscreenchange', syncFullscreenIcon);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (prefs.wakeLock) applyWakeLock(true);
    scheduleDraw();
  } else {
    if (resizeRaf) {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = 0;
    }
    if (wakeLockSentinel) {
      wakeLockSentinel.release().catch(() => {});
      wakeLockSentinel = null;
    }
  }
});

window.addEventListener('resize', scheduleDraw);
window.addEventListener('hashchange', () => {
  const idx = readHashMode();
  if (idx >= 0) setMode(idx, true);
});

// Keyboard navigation
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  const tag = event.target?.tagName;
  if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (dialog.open) {
    if (event.key === 'Escape') {
      dialog.close();
    }
    return;
  }

  if (event.key === 'ArrowRight' || event.key === 'ArrowDown' || event.key === 'PageDown') {
    event.preventDefault();
    setMode(modeIndex + 1, true);
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp' || event.key === 'PageUp') {
    event.preventDefault();
    setMode(modeIndex - 1, true);
  } else if (event.key >= '1' && event.key <= '8') {
    event.preventDefault();
    setMode(Number(event.key) - 1, true);
  } else if (event.key === 'h' || event.key === 'H') {
    event.preventDefault();
    setHudVisible(!hudVisible, true);
  } else if (event.key === ' ' && (event.target === stage || event.target === document.body || event.target === document.documentElement)) {
    event.preventDefault();
    setHudVisible(!hudVisible, true);
  } else if (event.key === 'Enter' && event.target === stage) {
    event.preventDefault();
    setHudVisible(!hudVisible, true);
  } else if (event.key === 'f' || event.key === 'F') {
    event.preventDefault();
    toggleFullscreen();
  } else if (event.key === 'o' || event.key === 'O') {
    event.preventDefault();
    cycleSubOption();
  } else if (event.key === '?') {
    event.preventDefault();
    updateWakeLockNote();
    dialog.showModal();
  } else if (event.key === 'Escape' && !hudVisible) {
    event.preventDefault();
    setHudVisible(true, false);
  }
});

// Global error escape hatch
function surfaceError() {
  if (errorBanner) errorBanner.hidden = false;
}
window.addEventListener('error', surfaceError);
window.addEventListener('unhandledrejection', surfaceError);

translate();
drawPattern();
if (prefs.wakeLock) applyWakeLock(true);
