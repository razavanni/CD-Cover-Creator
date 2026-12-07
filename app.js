'use strict';

/* =========================================================================
   CD Cover Creator – läuft komplett lokal im Browser (index.html öffnen).
   Alle Maße intern in Millimetern. Export mit 300 dpi.
   ========================================================================= */

const MM_PER_PT = 25.4 / 72;
const EXPORT_DPI = 300;
const PX = EXPORT_DPI / 25.4;           // Pixel pro mm beim Export
const STORAGE_KEY = 'cd-cover-creator.project.v1';
const A4_GAP = 8;                        // Abstand zwischen Teilen auf A4 (mm)
const ZOOM_MIN = 0.25, ZOOM_MAX = 4;

const FONTS = [
  'Arial', 'Arial Black', 'Bahnschrift', 'Calibri', 'Cambria', 'Candara', 'Comic Sans MS',
  'Consolas', 'Constantia', 'Courier New', 'Franklin Gothic Medium', 'Georgia', 'Impact',
  'Lucida Console', 'Palatino Linotype', 'Segoe Print', 'Segoe Script', 'Segoe UI',
  'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana',
];

const SWATCHES = [
  '#ffffff', '#f1f1f1', '#9aa0a6', '#222222', '#000000', '#1d3557', '#457b9d', '#a8dadc',
  '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51', '#e63946', '#8e44ad',
];

const PRESETS = [
  { id: 'dvd', label: 'Hochkant', w: 135, h: 190, d: 14 },
  { id: 'quer', label: 'Quer', w: 190, h: 135, d: 14 },
  { id: 'slim', label: 'Slim', w: 135, h: 190, d: 7 },
];

const PANEL_LABELS = { front: 'Vorderseite', back: 'Rückseite', spine: 'Rücken', wrap: 'Gesamt' };
const TAB_ORDER = ['front', 'back', 'spine', 'wrap'];

/* ---------------------------------------------------------------- Icons */

const ICONS = {
  disc: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><path d="M12 2a10 10 0 0 1 10 10"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  filePlus: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="M9 15h6"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  folder: '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  square: '<rect x="3" y="3" width="18" height="18" rx="2"/>',
  type: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  chevronUp: '<path d="m18 15-6-6-6 6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  alignLeft: '<path d="M21 6H3"/><path d="M15 12H3"/><path d="M17 18H3"/>',
  alignCenter: '<path d="M21 6H3"/><path d="M17 12H7"/><path d="M19 18H5"/>',
  alignRight: '<path d="M21 6H3"/><path d="M21 12H9"/><path d="M21 18H7"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.4 10.4 0 0 1 12 5c7 0 10 7 10 7a13.2 13.2 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.39-1.61"/><path d="m2 2 20 20"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
  loader: '<path d="M21 12a9 9 0 1 1-6.22-8.56"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  pointer: '<path d="m3 3 7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/><path d="m13 13 6 6"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7l10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
  crosshairH: '<path d="M12 3v18"/><rect x="6" y="8" width="12" height="8" rx="1"/>',
  crosshairV: '<path d="M3 12h18"/><rect x="8" y="6" width="8" height="12" rx="1"/>',
};

function icon(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'i');
  s.innerHTML = ICONS[name] || '';
  return s;
}

function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(el => {
    if (!el.querySelector(':scope > svg.i')) el.prepend(icon(el.dataset.icon));
  });
}

/* ---------------------------------------------------------------- State */

let idCounter = 0;
const newId = () => 'el' + Date.now().toString(36) + (idCounter++).toString(36);

function textEl(props) {
  return Object.assign({
    id: newId(), type: 'text', text: 'Text', x: 0.5, y: 0.5,
    font: 'Arial', size: 24, bold: false, italic: false, color: '#111111',
    align: 'center', lineHeight: 1.2, rotation: 0,
    strokeColor: '#ffffff', strokeWidth: 0, shadow: false, opacity: 1, hidden: false,
  }, props);
}

function imageEl(src, props) {
  return Object.assign({
    id: newId(), type: 'image', src, x: 0.5, y: 0.5, w: 0.5, rotation: 0, opacity: 1, hidden: false,
  }, props);
}

function bgImage(src, props) {
  return Object.assign({ src, fit: 'cover', zoom: 1, ox: 0, oy: 0, opacity: 1 }, props);
}

function defaultState() {
  return {
    version: 1,
    dims: { w: 135, h: 190, d: 14 },
    bleed: 2,
    spineDir: 'ttb',
    cropMarks: true,
    panels: {
      wrap: { bg: { color: '#ffffff', transparent: false, image: null }, elements: [] },
      back: {
        bg: { color: '#f1f1f1', transparent: false, image: null },
        elements: [
          textEl({ text: 'Tracklist', y: 0.12, size: 20, bold: true }),
          textEl({
            text: '1.  Erster Titel\n2.  Zweiter Titel\n3.  Dritter Titel\n4.  Vierter Titel\n5.  Fünfter Titel',
            x: 0.15, y: 0.38, size: 12, align: 'left', lineHeight: 1.6,
          }),
        ],
      },
      spine: {
        bg: { color: '#1d3557', transparent: false, image: null },
        elements: [textEl({ text: 'KÜNSTLER  •  ALBUMTITEL', size: 11, bold: true, color: '#ffffff' })],
      },
      front: {
        bg: { color: '#1d3557', transparent: false, image: null },
        elements: [
          textEl({ text: 'ALBUMTITEL', y: 0.3, size: 34, bold: true, color: '#ffffff' }),
          textEl({ text: 'Künstler', y: 0.4, size: 20, color: '#a8dadc' }),
        ],
      },
    },
  };
}

function normalize(o) {
  if (!o || typeof o !== 'object' || !o.panels || !o.dims) throw new Error('Keine gültige Projektdatei.');
  const d = defaultState();
  const s = { ...d, ...o, dims: { ...d.dims, ...o.dims }, panels: {} };
  for (const k of Object.keys(d.panels)) {
    const p = o.panels[k] || {};
    const bg = { ...d.panels[k].bg, ...(p.bg || {}) };
    if (bg.image) bg.image = bgImage(bg.image.src, bg.image);
    s.panels[k] = {
      bg,
      elements: (p.elements || []).map(el => (el.type === 'image' ? imageEl(el.src, el) : textEl(el))),
    };
  }
  return s;
}

let state = loadAutosave() || defaultState();
const ui = { tab: 'front', sel: null, hover: null, zoom: 1, guides: true, dropPanel: null, snap: null };

function findEl(id) {
  if (!id) return null;
  for (const [panel, p] of Object.entries(state.panels)) {
    const idx = p.elements.findIndex(e => e.id === id);
    if (idx >= 0) return { panel, el: p.elements[idx], idx };
  }
  return null;
}

/* ------------------------------------------------------------- Verlauf */

const hist = { stack: [], idx: -1, timer: null };
const srcIntern = new Map();
const srcList = [];

// Bilder (große data-URLs) werden im Verlauf nur einmal gespeichert
function snapshot() {
  return JSON.stringify(state, (k, v) => {
    if (k === 'src' && typeof v === 'string') {
      let i = srcIntern.get(v);
      if (i == null) { i = srcList.length; srcList.push(v); srcIntern.set(v, i); }
      return '@@' + i;
    }
    return v;
  });
}

function restoreSnapshot(json) {
  state = JSON.parse(json, (k, v) => (k === 'src' && typeof v === 'string' && v.startsWith('@@') ? srcList[+v.slice(2)] : v));
}

function pushHistory() {
  clearTimeout(hist.timer);
  hist.timer = null;
  const snap = snapshot();
  if (hist.stack[hist.idx] === snap) return;
  hist.stack.splice(hist.idx + 1);
  hist.stack.push(snap);
  if (hist.stack.length > 150) hist.stack.shift();
  hist.idx = hist.stack.length - 1;
  updateUndoButtons();
}

function undo() {
  if (hist.timer) pushHistory();
  if (hist.idx <= 0) return;
  hist.idx--;
  applyHistory();
}

function redo() {
  if (hist.timer) pushHistory();
  if (hist.idx >= hist.stack.length - 1) return;
  hist.idx++;
  applyHistory();
}

function applyHistory() {
  restoreSnapshot(hist.stack[hist.idx]);
  if (!findEl(ui.sel)) ui.sel = null;
  buildAll();
  updateUndoButtons();
  scheduleAutosave();
}

function updateUndoButtons() {
  document.getElementById('btnUndo').disabled = hist.idx <= 0 && !hist.timer;
  document.getElementById('btnRedo').disabled = hist.idx >= hist.stack.length - 1;
}

/* ------------------------------------------------------------- Geometry */

function coverSize(s = state) {
  const { w, h, d } = s.dims;
  const b = s.bleed;
  return { tw: 2 * w + d + 2 * b, th: h + 2 * b };
}

/* Jede Seite hat ein eigenes Koordinatensystem in mm (Ursprung = linke obere
   Ecke der Seite ohne Beschnitt). Der Rücken ist gedreht, damit Text
   „liegend“ gesetzt werden kann. bg = Hintergrundfläche inkl. Beschnitt. */
function panelGeoms(s = state) {
  const { w: W, h: H, d: D } = s.dims;
  const b = s.bleed;
  const { tw, th } = coverSize(s);
  const g = {
    wrap: { m: new DOMMatrix(), w: tw, h: th, bg: { x: 0, y: 0, w: tw, h: th } },
    back: { m: new DOMMatrix().translate(b, b), w: W, h: H, bg: { x: -b, y: -b, w: W + b, h: H + 2 * b } },
    front: { m: new DOMMatrix().translate(b + W + D, b), w: W, h: H, bg: { x: 0, y: -b, w: W + b, h: H + 2 * b } },
  };
  const spineBg = { x: -b, y: 0, w: H + 2 * b, h: D };
  g.spine = s.spineDir === 'btt'
    ? { m: new DOMMatrix().translate(b + W, b + H).rotate(-90), w: H, h: D, bg: spineBg }
    : { m: new DOMMatrix().translate(b + W + D, b).rotate(90), w: H, h: D, bg: spineBg };
  return g;
}

/* --------------------------------------------------------------- Images */

const imgCache = new Map();

function getImg(src) {
  if (!src) return null;
  let img = imgCache.get(src);
  if (!img) {
    img = new Image();
    img.onload = () => requestRender();
    img.src = src;
    imgCache.set(src, img);
  }
  return img.complete && img.naturalWidth ? img : null;
}

function allImageSrcs() {
  const out = [];
  for (const p of Object.values(state.panels)) {
    if (p.bg.image) out.push(p.bg.image.src);
    for (const el of p.elements) if (el.type === 'image') out.push(el.src);
  }
  return out;
}

function allImagesReady() {
  return Promise.all(allImageSrcs().map(src => {
    getImg(src);
    const img = imgCache.get(src);
    if (img.complete) return Promise.resolve();
    return new Promise(r => {
      img.addEventListener('load', r, { once: true });
      img.addEventListener('error', r, { once: true });
    });
  }));
}

const readAsDataURL = file => new Promise((res, rej) => {
  const fr = new FileReader();
  fr.onload = () => res(fr.result);
  fr.onerror = () => rej(fr.error);
  fr.readAsDataURL(file);
});

const loadImg = src => new Promise((res, rej) => {
  const img = new Image();
  img.onload = () => res(img);
  img.onerror = () => rej(new Error('Bildformat wird nicht unterstützt.'));
  img.src = src;
});

// Sehr große Fotos auf max. 4000 px verkleinern (reicht für 300 dpi locker)
async function loadImageFile(file) {
  const url = await readAsDataURL(file);
  const img = await loadImg(url);
  const MAX = 4000;
  const m = Math.max(img.naturalWidth, img.naturalHeight);
  if (m <= MAX) return url;
  const k = MAX / m;
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k);
  c.height = Math.round(img.naturalHeight * k);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return file.type === 'image/png' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.92);
}

async function withImageFile(file, cb) {
  try {
    cb(await loadImageFile(file));
  } catch (err) {
    toast('Bild konnte nicht geladen werden: ' + err.message, 'err');
  }
}

function pickImage(cb) {
  const inp = document.getElementById('fileImage');
  inp.value = '';
  inp.onchange = () => { if (inp.files[0]) withImageFile(inp.files[0], cb); };
  inp.click();
}

/* ------------------------------------------------------------ Rendering */

function renderCover(ctx, scale, opts = {}) {
  const g = panelGeoms();
  const base = new DOMMatrix().scale(scale);
  const hits = [];
  const sides = ['back', 'spine', 'front'];

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();

  drawPanelBg(ctx, base, g.wrap, state.panels.wrap.bg);
  for (const k of sides) drawPanelBg(ctx, base, g[k], state.panels[k].bg);
  for (const k of [...sides, 'wrap']) drawPanelElements(ctx, base, k, g[k], scale, hits);
  if (opts.overlay) drawOverlay(ctx, base, g, scale, hits);
  return { hits, geoms: g };
}

function clipTo(ctx, r) {
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
}

function drawPanelBg(ctx, base, pg, bg) {
  const r = pg.bg;
  ctx.save();
  ctx.setTransform(base.multiply(pg.m));
  clipTo(ctx, r);
  if (!bg.transparent) {
    ctx.fillStyle = bg.color;
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  const im = bg.image;
  const img = im && getImg(im.src);
  if (img) {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    let dw, dh;
    if (im.fit === 'stretch') {
      dw = r.w * im.zoom; dh = r.h * im.zoom;
    } else {
      const s = (im.fit === 'contain' ? Math.min : Math.max)(r.w / iw, r.h / ih) * im.zoom;
      dw = iw * s; dh = ih * s;
    }
    const cx = r.x + r.w / 2 + im.ox * r.w;
    const cy = r.y + r.h / 2 + im.oy * r.h;
    ctx.globalAlpha = im.opacity;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  }
  ctx.restore();
}

function drawPanelElements(ctx, base, key, pg, scale, hits) {
  const pm = base.multiply(pg.m);
  ctx.save();
  ctx.setTransform(pm);
  clipTo(ctx, pg.bg);
  for (const el of state.panels[key].elements) {
    if (el.hidden) continue;
    const em = pm.translate(el.x * pg.w, el.y * pg.h).rotate(el.rotation || 0);
    ctx.save();
    ctx.globalAlpha = el.opacity ?? 1;
    let box, hm;
    if (el.type === 'text') {
      hm = em.scale(1 / scale);          // Text in Pixeln setzen -> saubere Schrift
      ctx.setTransform(hm);
      box = drawText(ctx, el, scale);
    } else {
      hm = em;
      ctx.setTransform(hm);
      box = drawImageEl(ctx, el, pg);
    }
    ctx.restore();
    hits.push({ id: el.id, panel: key, m: hm, box });
  }
  ctx.restore();
}

function drawText(ctx, el, scale) {
  const fontPx = el.size * MM_PER_PT * scale;
  ctx.font = `${el.italic ? 'italic ' : ''}${el.bold ? 'bold ' : ''}${fontPx}px "${el.font}", sans-serif`;
  ctx.textAlign = el.align;
  ctx.textBaseline = 'middle';
  const lines = String(el.text).split('\n');
  const lh = fontPx * el.lineHeight;
  const th = lh * lines.length;
  const maxW = Math.max(fontPx * 0.5, ...lines.map(l => ctx.measureText(l).width));
  const x0 = el.align === 'left' ? 0 : el.align === 'right' ? -maxW : -maxW / 2;
  if (el.shadow) {
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = fontPx * 0.12;
    ctx.shadowOffsetX = ctx.shadowOffsetY = fontPx * 0.04;
  }
  lines.forEach((ln, i) => {
    const y = -th / 2 + lh * (i + 0.5);
    if (el.strokeWidth > 0) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = el.strokeWidth * MM_PER_PT * scale * 2;
      ctx.strokeStyle = el.strokeColor;
      ctx.strokeText(ln, 0, y);
    }
    ctx.fillStyle = el.color;
    ctx.fillText(ln, 0, y);
  });
  return { x: x0, y: -th / 2, w: maxW, h: th };
}

function drawImageEl(ctx, el, pg) {
  const w = el.w * pg.w;
  const img = getImg(el.src);
  if (!img) return { x: -w / 2, y: -w / 2, w, h: w };
  const h = w * img.naturalHeight / img.naturalWidth;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  return { x: -w / 2, y: -h / 2, w, h };
}

/* Hilfslinien, aktive Seite, Auswahl und Griffe (nur in der Vorschau) */
function drawOverlay(ctx, base, g, scale, hits) {
  const { w: W, d: D } = state.dims;
  const b = state.bleed;
  const { tw, th } = coverSize();
  const dpr = window.devicePixelRatio || 1;
  const px = dpr / scale;                       // 1 Bildschirmpixel in mm

  if (ui.guides) {
    ctx.save();
    ctx.setTransform(base);
    if (b > 0) {
      ctx.fillStyle = 'rgba(10,12,16,0.5)';
      ctx.beginPath();
      ctx.rect(0, 0, tw, th);
      ctx.rect(b, b, tw - 2 * b, th - 2 * b);
      ctx.fill('evenodd');
    }
    ctx.lineWidth = px;
    ctx.setLineDash([5 * px, 4 * px]);
    ctx.strokeStyle = 'rgba(255,100,100,0.95)';
    ctx.strokeRect(b, b, tw - 2 * b, th - 2 * b);
    ctx.strokeStyle = 'rgba(80,180,255,0.95)';
    for (const x of [b + W, b + W + D]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, th);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Aktive Seite bzw. Ablage-Ziel hervorheben
  const hl = ui.dropPanel || ui.tab;
  const strong = !!ui.dropPanel;
  const pg = g[hl];
  ctx.save();
  ctx.setTransform(base.multiply(pg.m));
  ctx.setLineDash([]);
  ctx.lineWidth = (strong ? 3 : 1.5) * px;
  ctx.strokeStyle = strong ? 'rgba(124,140,255,1)' : 'rgba(124,140,255,0.7)';
  if (strong) {
    ctx.fillStyle = 'rgba(124,140,255,0.18)';
    ctx.fillRect(0, 0, pg.w, pg.h);
  }
  const inset = hl === 'wrap' ? b : 0;
  ctx.strokeRect(inset + ctx.lineWidth / 2, inset + ctx.lineWidth / 2, pg.w - 2 * inset - ctx.lineWidth, pg.h - 2 * inset - ctx.lineWidth);
  ctx.restore();

  // Einrast-Linien
  if (ui.snap) {
    const sp = g[ui.snap.panel];
    ctx.save();
    ctx.setTransform(base.multiply(sp.m));
    ctx.strokeStyle = '#ff4fd8';
    ctx.lineWidth = px;
    ctx.setLineDash([]);
    if (ui.snap.x) { ctx.beginPath(); ctx.moveTo(sp.w / 2, 0); ctx.lineTo(sp.w / 2, sp.h); ctx.stroke(); }
    if (ui.snap.y) { ctx.beginPath(); ctx.moveTo(0, sp.h / 2); ctx.lineTo(sp.w, sp.h / 2); ctx.stroke(); }
    ctx.restore();
  }

  // Hover
  const hov = ui.hover && ui.hover !== ui.sel && hits.find(h => h.id === ui.hover);
  if (hov) {
    const pts = boxCorners(hov, 3 * dpr);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = 'rgba(124,140,255,0.8)';
    ctx.lineWidth = dpr;
    polygon(ctx, pts);
    ctx.stroke();
    ctx.restore();
  }

  // Auswahl mit Griffen
  const sel = ui.sel && hits.find(h => h.id === ui.sel);
  if (sel) {
    const hd = handleGeometry(sel);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = '#7c8cff';
    ctx.lineWidth = 1.5 * dpr;
    polygon(ctx, hd.corners);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hd.topMid.x, hd.topMid.y);
    ctx.lineTo(hd.rot.x, hd.rot.y);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    const s = 4.5 * dpr;
    for (const c of hd.corners) {
      ctx.fillRect(c.x - s, c.y - s, 2 * s, 2 * s);
      ctx.strokeRect(c.x - s, c.y - s, 2 * s, 2 * s);
    }
    ctx.beginPath();
    ctx.arc(hd.rot.x, hd.rot.y, 5 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function polygon(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

// Ecken der Box eines Elements in Canvas-Pixeln, mit Abstand padPx
function boxCorners(hit, padPx) {
  const u = 1 / Math.hypot(hit.m.a, hit.m.b);
  const p = padPx * u;
  const { x, y, w, h } = hit.box;
  return [[x - p, y - p], [x + w + p, y - p], [x + w + p, y + h + p], [x - p, y + h + p]]
    .map(([a, c]) => hit.m.transformPoint(new DOMPoint(a, c)));
}

function handleGeometry(hit) {
  const dpr = window.devicePixelRatio || 1;
  const u = 1 / Math.hypot(hit.m.a, hit.m.b);
  const p = 4 * dpr * u;
  const { x, y, w } = hit.box;
  return {
    corners: boxCorners(hit, 4 * dpr),
    topMid: hit.m.transformPoint(new DOMPoint(x + w / 2, y - p)),
    rot: hit.m.transformPoint(new DOMPoint(x + w / 2, y - p - 24 * dpr * u)),
    center: hit.m.transformPoint(new DOMPoint(0, 0)),
  };
}

/* -------------------------------------------------------------- Preview */

const canvas = document.getElementById('preview');
const pctx = canvas.getContext('2d');
const wrapEl = document.getElementById('canvasWrap');
let lastHits = [];
let lastGeoms = panelGeoms();
let previewScale = 1;
let cssPerMm = 1;
let renderQueued = false;

function fitScale() {
  const { tw, th } = coverSize();
  return Math.max(0.3, Math.min((wrapEl.clientWidth - 80) / tw, (wrapEl.clientHeight - 90) / th));
}

function layoutPreview() {
  const { tw, th } = coverSize();
  cssPerMm = fitScale() * ui.zoom;
  const dpr = window.devicePixelRatio || 1;
  const cw = Math.round(tw * cssPerMm * dpr), ch = Math.round(th * cssPerMm * dpr);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
    canvas.style.width = cw / dpr + 'px';
    canvas.style.height = ch / dpr + 'px';
  }
  previewScale = cw / tw;
  document.getElementById('zoomVal').textContent = Math.round(ui.zoom * 100) + ' %';
}

function updatePanelLabels() {
  const { w: W, d: D } = state.dims;
  const b = state.bleed;
  const s = canvas.clientWidth / coverSize().tw;
  const spans = { back: [b, W], spine: [b + W, D], front: [b + W + D, W] };
  const box = document.getElementById('panelLabels');
  box.replaceChildren(...Object.entries(spans).map(([k, [x, w]]) => h('div', {
    class: 'plabel' + (ui.tab === k || ui.tab === 'wrap' ? ' on' : ''),
    style: `left:${x * s}px;width:${w * s}px`,
  }, h('button', { onclick: () => selectTab(k), title: PANEL_LABELS[k] + ' bearbeiten' }, PANEL_LABELS[k]))));
}

function requestRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    layoutPreview();
    const r = renderCover(pctx, previewScale, { overlay: true });
    lastHits = r.hits;
    lastGeoms = r.geoms;
    updatePanelLabels();
  });
}

new ResizeObserver(requestRender).observe(wrapEl);

function setZoom(z, anchor) {
  const old = ui.zoom;
  ui.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
  if (ui.zoom === old) return;
  // Punkt unter der Maus beim Zoomen festhalten
  const r = wrapEl.getBoundingClientRect();
  const ax = anchor ? anchor.x - r.left : r.width / 2;
  const ay = anchor ? anchor.y - r.top : r.height / 2;
  const fx = (wrapEl.scrollLeft + ax) / wrapEl.scrollWidth;
  const fy = (wrapEl.scrollTop + ay) / wrapEl.scrollHeight;
  layoutPreview();
  wrapEl.scrollLeft = fx * wrapEl.scrollWidth - ax;
  wrapEl.scrollTop = fy * wrapEl.scrollHeight - ay;
  requestRender();
}

document.getElementById('zoomIn').onclick = () => setZoom(ui.zoom * 1.25);
document.getElementById('zoomOut').onclick = () => setZoom(ui.zoom / 1.25);
document.getElementById('zoomFit').onclick = () => setZoom(1);
document.getElementById('zoomVal').onclick = () => setZoom(1);
wrapEl.addEventListener('wheel', e => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  setZoom(ui.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12), { x: e.clientX, y: e.clientY });
}, { passive: false });

document.getElementById('chkGuides').onchange = e => { ui.guides = e.target.checked; requestRender(); };

/* --------------------------------------------------- Maus in der Vorschau */

function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return new DOMPoint((e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height);
}

function hitTest(p) {
  for (let i = lastHits.length - 1; i >= 0; i--) {
    const hh = lastHits[i];
    const q = hh.m.inverse().transformPoint(p);
    if (q.x >= hh.box.x && q.x <= hh.box.x + hh.box.w && q.y >= hh.box.y && q.y <= hh.box.y + hh.box.h) return hh;
  }
  return null;
}

function handleAt(p) {
  const sel = ui.sel && lastHits.find(hh => hh.id === ui.sel);
  if (!sel) return null;
  const dpr = window.devicePixelRatio || 1;
  const hd = handleGeometry(sel);
  const near = q => Math.hypot(q.x - p.x, q.y - p.y) <= 9 * dpr;
  if (near(hd.rot)) return { type: 'rotate', hit: sel, hd };
  if (hd.corners.some(near)) return { type: 'scale', hit: sel, hd };
  return null;
}

function panelAt(p) {
  for (const k of ['back', 'spine', 'front']) {
    const pg = lastGeoms[k];
    const q = new DOMMatrix().scale(previewScale).multiply(pg.m).inverse().transformPoint(p);
    if (q.x >= 0 && q.x <= pg.w && q.y >= 0 && q.y <= pg.h) return k;
  }
  return null;
}

let drag = null;

canvas.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const p = canvasPoint(e);
  const handle = handleAt(p);
  if (handle) {
    const { el } = findEl(handle.hit.id);
    const c = handle.hd.center;
    drag = {
      mode: handle.type, el, c,
      d0: Math.hypot(p.x - c.x, p.y - c.y) || 1,
      a0: Math.atan2(p.y - c.y, p.x - c.x),
      size0: el.size, w0: el.w, rot0: el.rotation || 0, moved: false,
    };
    canvas.setPointerCapture(e.pointerId);
    return;
  }
  const hit = hitTest(p);
  if (hit) {
    const { el } = findEl(hit.id);
    const tabChanged = ui.tab !== hit.panel;
    const selChanged = ui.sel !== hit.id;
    ui.sel = hit.id;
    ui.tab = hit.panel;
    if (tabChanged) buildPanelUI();
    else if (selChanged) { buildTabs(); buildElementList(); buildEditor(); }
    const pg = lastGeoms[hit.panel];
    const inv = new DOMMatrix().scale(previewScale).multiply(pg.m).inverse();
    drag = { mode: 'move', el, pg, panel: hit.panel, inv, start: inv.transformPoint(p), x0: el.x, y0: el.y, moved: false };
    canvas.setPointerCapture(e.pointerId);
  } else {
    ui.sel = null;
    const pk = panelAt(p);
    if (pk) ui.tab = pk;
    buildPanelUI();
  }
  requestRender();
});

canvas.addEventListener('pointermove', e => {
  const p = canvasPoint(e);
  if (!drag) {
    const handle = handleAt(p);
    const hit = handle ? null : hitTest(p);
    canvas.style.cursor = handle ? (handle.type === 'rotate' ? 'grab' : 'nwse-resize') : hit ? 'move' : 'default';
    const hov = hit ? hit.id : null;
    if (hov !== ui.hover) { ui.hover = hov; requestRender(); }
    return;
  }
  const el = drag.el;
  if (drag.mode === 'move') {
    const q = drag.inv.transformPoint(p);
    let x = drag.x0 + (q.x - drag.start.x) / drag.pg.w;
    let y = drag.y0 + (q.y - drag.start.y) / drag.pg.h;
    let sx = false, sy = false;
    if (!e.altKey) {
      if (Math.abs(x - 0.5) * drag.pg.w < 1.5) { x = 0.5; sx = true; }
      if (Math.abs(y - 0.5) * drag.pg.h < 1.5) { y = 0.5; sy = true; }
    }
    ui.snap = sx || sy ? { panel: drag.panel, x: sx, y: sy } : null;
    el.x = x;
    el.y = y;
  } else if (drag.mode === 'scale') {
    const k = Math.hypot(p.x - drag.c.x, p.y - drag.c.y) / drag.d0;
    if (el.type === 'text') el.size = Math.min(500, Math.max(1, Math.round(drag.size0 * k * 2) / 2));
    else el.w = Math.min(3, Math.max(0.01, drag.w0 * k));
  } else if (drag.mode === 'rotate') {
    canvas.style.cursor = 'grabbing';
    let r = drag.rot0 + (Math.atan2(p.y - drag.c.y, p.x - drag.c.x) - drag.a0) * 180 / Math.PI;
    r = ((r + 540) % 360) - 180;
    const step = e.shiftKey ? 15 : 90;
    const near = Math.round(r / step) * step;
    if (e.shiftKey || (!e.altKey && Math.abs(r - near) < 4)) r = near;
    el.rotation = Math.round(r);
  }
  drag.moved = true;
  requestRender();
});

function endDrag() {
  if (!drag) return;
  const moved = drag.moved;
  drag = null;
  ui.snap = null;
  if (moved) { buildEditor(); changed(); }
  requestRender();
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', () => { if (!drag && ui.hover) { ui.hover = null; requestRender(); } });

canvas.addEventListener('dblclick', e => {
  const hit = hitTest(canvasPoint(e));
  if (!hit) return;
  const f = findEl(hit.id);
  if (f?.el.type === 'text') {
    const ta = document.querySelector('#editor textarea');
    if (ta) { ta.focus(); ta.select(); ta.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }
});

/* -------------------------------------------- Bilder per Drag & Drop */

const stage = document.getElementById('stage');
const dropOverlay = document.getElementById('dropOverlay');

function dropTarget(e) {
  return panelAt(canvasPoint(e)) || (ui.tab === 'wrap' ? 'wrap' : ui.tab);
}

stage.addEventListener('dragover', e => {
  if (!e.dataTransfer.types.includes('Files')) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
  const r = canvas.getBoundingClientRect();
  const over = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  const target = over ? (panelAt(canvasPoint(e)) || 'wrap') : ui.tab;
  dropOverlay.hidden = false;
  document.getElementById('dropMsg').textContent =
    `Loslassen: Hintergrundbild für ${target === 'wrap' ? 'das ganze Cover' : PANEL_LABELS[target]}`;
  if (ui.dropPanel !== target) { ui.dropPanel = target; requestRender(); }
});

function hideDrop() {
  dropOverlay.hidden = true;
  if (ui.dropPanel) { ui.dropPanel = null; requestRender(); }
}

stage.addEventListener('dragleave', e => { if (!stage.contains(e.relatedTarget)) hideDrop(); });

stage.addEventListener('drop', e => {
  e.preventDefault();
  const target = ui.dropPanel || dropTarget(e);
  hideDrop();
  const file = e.dataTransfer.files[0];
  if (!file) return;
  if (file.name.endsWith('.json')) { openProjectFile(file); return; }
  if (!file.type.startsWith('image/')) { toast('Bitte eine Bilddatei ablegen.', 'err'); return; }
  withImageFile(file, src => {
    const bg = state.panels[target].bg;
    bg.image = bgImage(src);
    if (target === 'wrap') for (const k of ['back', 'spine', 'front']) state.panels[k].bg.transparent = true;
    ui.tab = target;
    ui.sel = null;
    buildPanelUI();
    changed();
    toast(`Hintergrundbild für ${target === 'wrap' ? 'das ganze Cover' : PANEL_LABELS[target]} gesetzt`, 'ok');
  });
});

/* -------------------------------------------------------------- Tastatur */

document.addEventListener('keydown', e => {
  const inField = e.target instanceof Element && e.target.closest('input, textarea, select');
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();

  if (mod && key === 's') { e.preventDefault(); saveProject(); return; }
  if (mod && !inField && key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
  if (mod && !inField && (key === 'y' || (key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); return; }
  if (inField) return;

  if (e.key === 'Escape') {
    if (!document.getElementById('exportMenu').hidden) { closeMenu(); return; }
    if (ui.sel) { ui.sel = null; buildElementList(); buildEditor(); requestRender(); }
    return;
  }
  const f = findEl(ui.sel);
  if (!f) return;
  if (mod && key === 'd') { e.preventDefault(); duplicateEl(f); return; }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeEl(f.el.id); return; }
  const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const d = dirs[e.key];
  if (!d) return;
  e.preventDefault();
  const step = e.shiftKey ? 5 : 0.5; // mm
  const pg = panelGeoms()[f.panel];
  f.el.x += d[0] * step / pg.w;
  f.el.y += d[1] * step / pg.h;
  buildEditor();
  changed();
});

/* ------------------------------------------------------- UI-Bausteine */

function h(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || (v === false && k !== 'checked' && k !== 'selected')) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'value' || k === 'checked' || k === 'selected') e[k] = v;
    else e.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    e.append(c instanceof Node ? c : document.createTextNode(c));
  }
  return e;
}

const round = (v, step) => +v.toFixed((String(step).split('.')[1] || '').length);

function field(label, ...controls) {
  return h('div', { class: 'field' }, h('span', { class: 'lbl' }, label), ...controls);
}

function cardHead(title, ...right) {
  return h('div', { class: 'card-head' }, h('span', { class: 'card-title' }, title), right.length ? h('div', { class: 'btnrow' }, ...right) : null);
}

function unitInput(input, unit) {
  return h('div', { class: 'unit-input' }, input, unit ? h('span', { class: 'unit' }, unit) : null);
}

function num(obj, key, opts = {}, after) {
  return unitInput(h('input', {
    type: 'number', min: opts.min, max: opts.max, step: opts.step ?? 1, value: obj[key],
    oninput: e => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v)) { obj[key] = v; after?.(); changed(); }
    },
  }), opts.unit);
}

function setRangeFill(r) {
  const p = (r.value - r.min) / (r.max - r.min) * 100;
  r.style.setProperty('--p', p + '%');
}

/* Schieberegler + Zahlenfeld. toView/fromView rechnen z. B. 0..1 in % um. */
function slider(label, obj, key, o) {
  const tv = o.toView || (v => v), fv = o.fromView || (v => v);
  const r = h('input', { type: 'range', min: o.min, max: o.max, step: o.step, value: tv(obj[key]) });
  const n = h('input', { type: 'number', step: o.step, value: round(tv(obj[key]), o.step) });
  setRangeFill(r);
  r.oninput = () => { const v = +r.value; obj[key] = fv(v); n.value = round(v, o.step); setRangeFill(r); changed(); };
  n.oninput = () => {
    const v = parseFloat(n.value);
    if (!isNaN(v)) { obj[key] = fv(v); r.value = v; setRangeFill(r); changed(); }
  };
  return h('div', { class: 'slider-row' }, h('span', { class: 'sl-label' }, label), r, unitInput(n, o.unit));
}

const PCT = { toView: v => v * 100, fromView: v => v / 100, unit: '%' };

function colorCtl(obj, key, { swatches = false, after } = {}) {
  const sw = h('label', { class: 'color-swatch', style: `--c:${obj[key]}`, title: 'Farbe wählen' });
  const inp = h('input', { type: 'color', value: obj[key] });
  const hex = h('input', { type: 'text', class: 'hex', value: obj[key], maxlength: 7, spellcheck: 'false' });
  sw.append(inp);
  const set = v => {
    obj[key] = v;
    inp.value = v;
    hex.value = v;
    sw.style.setProperty('--c', v);
    after?.();
    changed();
  };
  inp.oninput = () => set(inp.value);
  hex.onchange = () => {
    let v = hex.value.trim();
    if (!v.startsWith('#')) v = '#' + v;
    if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + [...v.slice(1)].map(c => c + c).join('');
    if (/^#[0-9a-f]{6}$/i.test(v)) set(v.toLowerCase());
    else hex.value = obj[key];
  };
  const row = h('div', { class: 'color-ctl' }, sw, hex);
  if (!swatches) return row;
  return h('div', {}, row, h('div', { class: 'swatches' },
    SWATCHES.map(c => h('button', { type: 'button', style: `--c:${c}`, title: c, onclick: () => set(c) }))));
}

function seg(options, cur, onchange) {
  const wrap = h('div', { class: 'seg' });
  for (const [v, label, title] of options) {
    const b = h('button', {
      type: 'button', class: v === cur ? 'on' : '', title,
      onclick: () => {
        wrap.querySelectorAll('button').forEach(x => x.classList.remove('on'));
        b.classList.add('on');
        onchange(v);
      },
    }, label);
    wrap.append(b);
  }
  return wrap;
}

function toggleBtn(label, obj, key, title, style) {
  const b = h('button', {
    type: 'button', class: 'tbtn' + (obj[key] ? ' on' : ''), title, style,
    onclick: () => { obj[key] = !obj[key]; b.classList.toggle('on', obj[key]); changed(); },
  }, label);
  return b;
}

function switchCtl(label, obj, key, after) {
  return h('label', { class: 'switch' },
    h('input', { type: 'checkbox', checked: !!obj[key], onchange: e => { obj[key] = e.target.checked; after?.(); changed(); } }),
    h('span', { class: 'switch-track' }),
    label);
}

function btn(label, iconName, onclick, cls = 'btn sm', title) {
  return h('button', { type: 'button', class: cls, onclick, title }, iconName ? icon(iconName) : null, label);
}

function iconBtn(iconName, title, onclick, cls = 'icon-btn xs') {
  return h('button', { type: 'button', class: cls, title, onclick: e => { e.stopPropagation(); onclick(); } }, icon(iconName));
}

/* ------------------------------------------------------------- Toasts */

function toast(msg, type = 'ok', ms = 2600) {
  const iconName = { ok: 'check', err: 'alert', busy: 'loader', info: 'info' }[type] || 'info';
  const t = h('div', { class: 'toast ' + type }, icon(iconName), h('span', {}, msg));
  document.getElementById('toasts').append(t);
  const close = () => { t.classList.add('out'); setTimeout(() => t.remove(), 220); };
  if (ms) setTimeout(close, ms);
  return close;
}

/* --------------------------------------------------------- Seitenleiste */

function currentPreset() {
  const { w, h: hh, d } = state.dims;
  return PRESETS.find(p => p.w === w && p.h === hh && p.d === d)?.id || 'custom';
}

const cm = v => (v / 10).toLocaleString('de-DE', { maximumFractionDigits: 2 });

function buildFormat() {
  const s = state;
  const card = document.getElementById('formatCard');
  const sumDims = h('span', { class: 'sum-dims' });
  const updateSummary = () => { sumDims.textContent = `${cm(s.dims.w)} × ${cm(s.dims.h)} × ${cm(s.dims.d)} cm`; };
  updateSummary();

  const presetBox = h('div', { class: 'presets' });
  const renderPresets = () => {
    const cur = currentPreset();
    presetBox.replaceChildren(...PRESETS.map(p => {
      const k = 26 / Math.max(p.w, p.h);
      return h('button', {
        type: 'button', class: 'preset' + (cur === p.id ? ' on' : ''),
        onclick: () => { Object.assign(s.dims, { w: p.w, h: p.h, d: p.d }); buildFormat(); changed(); },
      },
        h('span', { class: 'shape', style: `width:${p.w * k}px;height:${p.h * k}px` }),
        p.label,
        h('small', {}, `${cm(p.w)} × ${cm(p.h)} × ${cm(p.d)}`));
    }));
  };
  renderPresets();
  const afterDims = () => { renderPresets(); updateSummary(); };

  card.replaceChildren(
    h('summary', {}, h('span', { class: 'card-title' }, 'Format der Hülle'), sumDims, h('span', { class: 'chev' }, icon('chevronDown'))),
    h('div', { class: 'format-body' },
      presetBox,
      h('div', { class: 'row' },
        field('Breite', num(s.dims, 'w', { min: 20, max: 400, step: 0.5, unit: 'mm' }, afterDims)),
        field('Höhe', num(s.dims, 'h', { min: 20, max: 400, step: 0.5, unit: 'mm' }, afterDims)),
        field('Rücken', num(s.dims, 'd', { min: 0, max: 60, step: 0.5, unit: 'mm' }, afterDims))),
      h('div', { class: 'row' },
        h('div', { class: 'shrink', style: 'width:96px' }, field('Beschnitt', num(s, 'bleed', { min: 0, max: 10, step: 0.5, unit: 'mm' }))),
        field('Text auf dem Rücken', seg([['ttb', '↓ von oben', 'Von oben nach unten lesbar'], ['btt', '↑ von unten', 'Von unten nach oben lesbar']],
          s.spineDir, v => { s.spineDir = v; changed(); }))),
      switchCtl('Schnittmarken im A4-Export', s, 'cropMarks'),
      h('p', { class: 'info', id: 'a4info' })),
  );
  updateA4Info();
}

function updateA4Info() {
  const el = document.getElementById('a4info');
  if (!el) return;
  const lay = a4Layout();
  let t = `A4-Druck: ${lay.orient}, ${lay.arr === 'whole' ? 'am Stück' : 'in zwei Teilen (Rückseite + Rücken / Vorderseite)'}.`;
  if (lay.scale < 1) t += ` Passt nicht auf A4 – wird auf ${Math.round(lay.scale * 100)} % verkleinert!`;
  else if (lay.margin < 4) t += ' Sehr wenig Rand – evtl. randlos drucken.';
  el.textContent = t;
  el.classList.toggle('warn', lay.scale < 1 || lay.margin < 4);
}

function selectTab(k) {
  ui.tab = k;
  if (findEl(ui.sel)?.panel !== k) ui.sel = null;
  buildPanelUI();
  requestRender();
}

function buildTabs() {
  document.getElementById('tabs').replaceChildren(...TAB_ORDER.map(k =>
    h('button', { class: 'tab' + (ui.tab === k ? ' on' : ''), onclick: () => selectTab(k) }, PANEL_LABELS[k])));
}

function buildBg() {
  const bg = state.panels[ui.tab].bg;
  const sec = document.getElementById('panelBg');
  const im = bg.image;
  const setImage = src => { bg.image = bgImage(src); buildBg(); changed(); };

  const parts = [
    cardHead('Hintergrund'),
  ];
  if (ui.tab === 'wrap') {
    parts.push(h('div', { class: 'hint-box' }, icon('info'),
      h('span', {}, 'Ein Bild hier läuft über das ganze Cover. Es ist nur dort sichtbar, wo eine Seite keinen eigenen Hintergrund hat.')));
  }
  parts.push(
    h('div', { class: 'row' },
      field('Farbe', colorCtl(bg, 'color', { swatches: true, after: () => { if (bg.transparent) { bg.transparent = false; buildBg(); } } }))),
    h('div', { style: 'margin:-2px 0 12px' }, switchCtl('Keine Farbe (transparent)', bg, 'transparent')),
  );

  if (im) {
    parts.push(
      h('div', { class: 'bg-image' },
        h('img', { src: im.src, alt: '' }),
        h('div', { class: 'bg-actions' },
          btn('Bild ersetzen', 'upload', () => pickImage(setImage)),
          btn('Entfernen', 'trash', () => { bg.image = null; buildBg(); changed(); }, 'btn sm danger'))),
      field('Anpassung', seg([['cover', 'Füllen', 'Fläche ganz füllen, Ränder werden abgeschnitten'], ['contain', 'Einpassen', 'Ganzes Bild sichtbar'], ['stretch', 'Strecken', 'Auf die Fläche verzerren']],
        im.fit, v => { im.fit = v; changed(); })),
      slider('Zoom', im, 'zoom', { min: 20, max: 400, step: 1, ...PCT }),
      slider('Horizontal', im, 'ox', { min: -100, max: 100, step: 0.5, ...PCT }),
      slider('Vertikal', im, 'oy', { min: -100, max: 100, step: 0.5, ...PCT }),
      slider('Deckkraft', im, 'opacity', { min: 0, max: 100, step: 1, ...PCT }),
    );
  } else {
    parts.push(h('button', { type: 'button', class: 'drop-zone', onclick: () => pickImage(setImage) },
      icon('upload'), h('span', {}, 'Hintergrundbild wählen'), h('small', {}, 'oder Bild direkt auf die Vorschau ziehen')));
  }

  if (ui.tab === 'wrap') {
    parts.push(h('div', { class: 'btnrow', style: 'margin-top:8px' },
      btn('Alle Seiten transparent machen', 'layers', () => {
        for (const k of ['back', 'spine', 'front']) state.panels[k].bg.transparent = true;
        changed();
        toast('Rückseite, Rücken und Vorderseite sind jetzt transparent');
      })));
  }
  sec.replaceChildren(...parts);
}

function buildElementList() {
  const p = state.panels[ui.tab];
  const sec = document.getElementById('elements');
  const list = h('ul', { class: 'layers' });
  // Oben in der Liste = vorne im Bild
  for (let i = p.elements.length - 1; i >= 0; i--) {
    const el = p.elements[i];
    const thumb = el.type === 'text'
      ? h('span', { class: 'ly-thumb' }, 'T')
      : h('span', { class: 'ly-thumb' }, h('img', { src: el.src, alt: '' }));
    list.append(h('li', {
      class: (el.id === ui.sel ? 'sel' : '') + (el.hidden ? ' is-hidden' : ''),
      onclick: () => { ui.sel = el.id; buildElementList(); buildEditor(); requestRender(); },
      ondblclick: () => document.querySelector('#editor textarea')?.focus(),
    },
      thumb,
      h('span', { class: 'ly-name' }, el.type === 'text' ? (el.text.split('\n')[0].trim() || '(leerer Text)') : 'Bild'),
      h('span', { class: 'ly-actions' },
        iconBtn(el.hidden ? 'eyeOff' : 'eye', el.hidden ? 'Einblenden' : 'Ausblenden', () => { el.hidden = !el.hidden; buildElementList(); changed(); }),
        iconBtn('chevronUp', 'Nach vorne', () => moveEl(i, 1)),
        iconBtn('chevronDown', 'Nach hinten', () => moveEl(i, -1)),
        iconBtn('trash', 'Löschen', () => removeEl(el.id), 'icon-btn xs danger'))));
  }
  if (!p.elements.length) {
    list.append(h('li', { class: 'empty' }, 'Noch keine Texte oder Bilder auf dieser Seite.'));
  }
  sec.replaceChildren(
    cardHead('Ebenen', btn('Text', 'type', addText), btn('Bild', 'image', addImage)),
    list,
  );
}

function buildEditor() {
  const sec = document.getElementById('editor');
  const f = findEl(ui.sel);
  if (!f) {
    sec.replaceChildren(h('div', { class: 'empty-editor' },
      icon('pointer'),
      h('p', {}, 'Nichts ausgewählt'),
      h('p', { class: 'info' }, 'Klicke einen Text oder ein Bild in der Vorschau oder in der Ebenenliste an, um es zu bearbeiten.')));
    return;
  }
  const el = f.el;
  const parts = [];
  if (el.type === 'text') {
    const ta = h('textarea', {
      rows: Math.min(14, Math.max(2, el.text.split('\n').length + 1)), value: el.text, spellcheck: 'false',
      placeholder: 'Text eingeben…',
      oninput: e => {
        el.text = e.target.value;
        const li = document.querySelector('#elements li.sel .ly-name');
        if (li) li.textContent = el.text.split('\n')[0].trim() || '(leerer Text)';
        changed();
      },
    });
    parts.push(
      cardHead('Text'),
      ta,
      h('div', { class: 'row' },
        field('Schriftart', h('select', { onchange: e => { el.font = e.target.value; changed(); } },
          FONTS.map(x => h('option', { value: x, selected: x === el.font, style: `font-family:"${x}"` }, x)))),
        h('div', { class: 'shrink', style: 'width:92px' }, field('Größe', num(el, 'size', { min: 1, max: 500, step: 0.5, unit: 'pt' })))),
      h('div', { class: 'row' },
        field('Stil', h('div', { class: 'tbtn-group' },
          toggleBtn('B', el, 'bold', 'Fett', 'font-weight:700'),
          toggleBtn('I', el, 'italic', 'Kursiv', 'font-style:italic;font-family:Georgia,serif'))),
        field('Ausrichtung', seg([
          ['left', icon('alignLeft'), 'Linksbündig'],
          ['center', icon('alignCenter'), 'Zentriert'],
          ['right', icon('alignRight'), 'Rechtsbündig'],
        ], el.align, v => { el.align = v; changed(); }))),
      field('Farbe', colorCtl(el, 'color', { swatches: true })),
      slider('Zeilenabstand', el, 'lineHeight', { min: 0.6, max: 3, step: 0.05 }),
      h('div', { class: 'sub-title' }, 'Effekte'),
      h('div', { class: 'row' },
        field('Kontur', colorCtl(el, 'strokeColor')),
        h('div', { class: 'shrink', style: 'width:92px' }, field('Stärke', num(el, 'strokeWidth', { min: 0, max: 20, step: 0.25, unit: 'pt' })))),
      h('div', { style: 'margin-bottom:6px' }, switchCtl('Schatten', el, 'shadow')),
    );
  } else {
    parts.push(
      cardHead('Bild', btn('Ersetzen', 'upload', () => pickImage(src => { el.src = src; buildElementList(); changed(); }))),
      slider('Größe', el, 'w', { min: 1, max: 200, step: 0.5, ...PCT }),
    );
  }
  parts.push(
    h('div', { class: 'sub-title' }, 'Position'),
    slider('Horizontal', el, 'x', { min: -25, max: 125, step: 0.1, ...PCT }),
    slider('Vertikal', el, 'y', { min: -25, max: 125, step: 0.1, ...PCT }),
    slider('Drehung', el, 'rotation', { min: -180, max: 180, step: 1, unit: '°' }),
    slider('Deckkraft', el, 'opacity', { min: 0, max: 100, step: 1, ...PCT }),
    h('div', { class: 'btnrow', style: 'margin-top:10px' },
      btn('Mitte ↔', 'crosshairH', () => { el.x = 0.5; buildEditor(); changed(); }, 'btn sm', 'Horizontal zentrieren'),
      btn('Mitte ↕', 'crosshairV', () => { el.y = 0.5; buildEditor(); changed(); }, 'btn sm', 'Vertikal zentrieren'),
      btn('Duplizieren', 'copy', () => duplicateEl(f), 'btn sm', 'Duplizieren (Strg+D)'),
      btn('Löschen', 'trash', () => removeEl(el.id), 'btn sm danger', 'Löschen (Entf)')),
  );
  sec.replaceChildren(...parts);
}

function buildPanelUI() {
  buildTabs();
  buildBg();
  buildElementList();
  buildEditor();
}

function buildAll() {
  buildFormat();
  buildPanelUI();
  requestRender();
}

/* ------------------------------------------------------ Element-Aktionen */

function addElement(el) {
  state.panels[ui.tab].elements.push(el);
  ui.sel = el.id;
  buildPanelUI();
  changed();
}

function addText() {
  const props = ui.tab === 'spine' ? { size: 11 } : {};
  const bg = state.panels[ui.tab].bg;
  if (!bg.transparent && isDark(bg.color)) props.color = '#ffffff';
  addElement(textEl(props));
  const ta = document.querySelector('#editor textarea');
  if (ta) { ta.focus(); ta.select(); }
}

function addImage() {
  pickImage(src => addElement(imageEl(src, { w: ui.tab === 'spine' ? 0.06 : ui.tab === 'wrap' ? 0.2 : 0.4 })));
}

function isDark(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) < 140;
}

function removeEl(id) {
  const f = findEl(id);
  if (!f) return;
  state.panels[f.panel].elements.splice(f.idx, 1);
  if (ui.sel === id) ui.sel = null;
  buildPanelUI();
  changed();
}

function moveEl(i, dir) {
  const arr = state.panels[ui.tab].elements;
  const j = i + dir;
  if (j < 0 || j >= arr.length) return;
  [arr[i], arr[j]] = [arr[j], arr[i]];
  buildElementList();
  changed();
}

function duplicateEl(f) {
  const copy = { ...JSON.parse(JSON.stringify(f.el)), id: newId(), x: f.el.x + 0.03, y: f.el.y + 0.03 };
  state.panels[f.panel].elements.splice(f.idx + 1, 0, copy);
  ui.sel = copy.id;
  ui.tab = f.panel;
  buildPanelUI();
  changed();
}

/* ---------------------------------------------------- Speichern / Laden */

let saveTimer = null;

function changed() {
  requestRender();
  updateA4Info();
  clearTimeout(hist.timer);
  hist.timer = setTimeout(pushHistory, 400);
  updateUndoButtons();
  scheduleAutosave();
}

function scheduleAutosave() {
  clearTimeout(saveTimer);
  setSaveState('Änderungen werden gespeichert…');
  saveTimer = setTimeout(autosave, 700);
}

function setSaveState(t, warn = false) {
  const el = document.getElementById('saveState');
  el.textContent = t;
  el.classList.toggle('warn', warn);
}

function autosave() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    setSaveState('Automatisch gespeichert');
  } catch {
    setSaveState('Bilder zu groß für Autospeichern – bitte „Speichern“ nutzen', true);
  }
}

function loadAutosave() {
  try {
    const t = localStorage.getItem(STORAGE_KEY);
    return t ? normalize(JSON.parse(t)) : null;
  } catch {
    return null;
  }
}

function baseName() {
  const t = state.panels.front.elements.find(e => e.type === 'text')?.text.split('\n')[0] || '';
  const slug = t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || 'cd-cover';
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function saveProject() {
  const name = baseName() + '.cdcover.json';
  downloadBlob(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }), name);
  toast('Projekt gespeichert: ' + name);
}

async function openProjectFile(file) {
  try {
    state = normalize(JSON.parse(await file.text()));
    ui.sel = null;
    buildAll();
    changed();
    toast('Projekt geöffnet: ' + file.name);
  } catch (err) {
    toast('Projekt konnte nicht geöffnet werden: ' + err.message, 'err', 5000);
  }
}

document.getElementById('btnSave').onclick = saveProject;

document.getElementById('btnOpen').onclick = () => {
  const inp = document.getElementById('fileProject');
  inp.value = '';
  inp.onchange = () => { if (inp.files[0]) openProjectFile(inp.files[0]); };
  inp.click();
};

document.getElementById('btnNew').onclick = () => {
  if (!confirm('Neues Projekt beginnen? Das aktuelle Cover wird verworfen (Rückgängig ist danach noch möglich).')) return;
  state = defaultState();
  ui.sel = null;
  ui.tab = 'front';
  buildAll();
  changed();
};

document.getElementById('btnUndo').onclick = undo;
document.getElementById('btnRedo').onclick = redo;

const helpDialog = document.getElementById('helpDialog');
document.getElementById('btnHelp').onclick = () => helpDialog.showModal();
helpDialog.addEventListener('click', e => {
  if (e.target === helpDialog || e.target.closest('[data-close]')) helpDialog.close();
});

/* --------------------------------------------------------------- Export */

async function renderExportCover() {
  await allImagesReady();
  const { tw, th } = coverSize();
  const c = document.createElement('canvas');
  c.width = Math.round(tw * PX);
  c.height = Math.round(th * PX);
  renderCover(c.getContext('2d'), PX);
  return c;
}

function cropCanvas(src, xmm, ymm, wmm, hmm) {
  const c = document.createElement('canvas');
  c.width = Math.round(wmm * PX);
  c.height = Math.round(hmm * PX);
  c.getContext('2d').drawImage(src, Math.round(xmm * PX), Math.round(ymm * PX), c.width, c.height, 0, 0, c.width, c.height);
  return c;
}

/* A4-Anordnung: am Stück (quer/hoch) oder – falls zu groß – in zwei Teilen
   (Rückseite+Rücken und Vorderseite), jeweils mit Beschnitt. */
function a4Layout(s = state) {
  const { w: W, d: D } = s.dims;
  const b = s.bleed;
  const { tw, th } = coverSize(s);
  const whole = [{ sx: 0, sw: tw, folds: [b + W, b + W + D] }];
  const split = [
    { sx: 0, sw: b + W + D + b, folds: [b + W] },
    { sx: b + W + D - b, sw: W + 2 * b, folds: [] },
  ];
  const L = { pw: 297, ph: 210, orient: 'Querformat' };
  const P = { pw: 210, ph: 297, orient: 'Hochformat' };
  const cands = [
    { ...L, arr: 'whole', pieces: whole, bw: tw, bh: th },
    { ...P, arr: 'whole', pieces: whole, bw: tw, bh: th },
    { ...P, arr: 'v', pieces: split, bw: Math.max(split[0].sw, split[1].sw), bh: 2 * th + A4_GAP },
    { ...L, arr: 'v', pieces: split, bw: Math.max(split[0].sw, split[1].sw), bh: 2 * th + A4_GAP },
    { ...L, arr: 'h', pieces: split, bw: split[0].sw + split[1].sw + A4_GAP, bh: th },
    { ...P, arr: 'h', pieces: split, bw: split[0].sw + split[1].sw + A4_GAP, bh: th },
  ].map(c => ({ ...c, margin: Math.min((c.pw - c.bw) / 2, (c.ph - c.bh) / 2) }));

  let best = cands.find(c => c.margin >= 4) || cands.find(c => c.margin >= 0);
  let scale = 1;
  if (!best) {
    best = cands
      .map(c => ({ ...c, scale: Math.min((c.pw - 10) / c.bw, (c.ph - 10) / c.bh) }))
      .sort((a, z) => z.scale - a.scale)[0];
    scale = best.scale;
  }
  let cx = (best.pw - best.bw * scale) / 2;
  let cy = (best.ph - best.bh * scale) / 2;
  const pieces = best.pieces.map(p => {
    const q = { ...p, sy: 0, sh: th, dx: cx, dy: cy };
    if (best.arr === 'v') cy += (th + A4_GAP) * scale;
    if (best.arr === 'h') cx += (p.sw + A4_GAP) * scale;
    return q;
  });
  return { pw: best.pw, ph: best.ph, orient: best.orient, arr: best.arr, scale, margin: best.margin, pieces };
}

function drawCropMarks(ctx, lay) {
  const b = state.bleed * lay.scale;
  const off = b + 1, len = 4;
  ctx.save();
  ctx.setTransform(PX, 0, 0, PX, 0, 0);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 0.15;
  const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  for (const p of lay.pieces) {
    const x = p.dx + b, y = p.dy + b;
    const w = p.sw * lay.scale - 2 * b, hh = p.sh * lay.scale - 2 * b;
    for (const [cx, sx] of [[x, -1], [x + w, 1]]) {
      for (const [cy, sy] of [[y, -1], [y + hh, 1]]) {
        line(cx + sx * off, cy, cx + sx * (off + len), cy);   // waagrecht
        line(cx, cy + sy * off, cx, cy + sy * (off + len));   // senkrecht
      }
    }
    // Falzmarken (gestrichelt) für den Rücken
    ctx.setLineDash([0.8, 0.6]);
    for (const f of p.folds) {
      const fx = p.dx + f * lay.scale;
      line(fx, y - off, fx, y - off - len);
      line(fx, y + hh + off, fx, y + hh + off + len);
    }
    ctx.setLineDash([]);
  }
  ctx.restore();
}

async function renderA4() {
  const lay = a4Layout();
  const cover = await renderExportCover();
  const page = document.createElement('canvas');
  page.width = Math.round(lay.pw * PX);
  page.height = Math.round(lay.ph * PX);
  const ctx = page.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, page.width, page.height);
  if (state.cropMarks) drawCropMarks(ctx, lay);   // zuerst, damit Bilder sie überdecken
  ctx.imageSmoothingQuality = 'high';
  for (const p of lay.pieces) {
    ctx.drawImage(cover,
      p.sx * PX, p.sy * PX, p.sw * PX, p.sh * PX,
      p.dx * PX, p.dy * PX, p.sw * lay.scale * PX, p.sh * lay.scale * PX);
  }
  return { page, lay };
}

const canvasBlob = (c, type, q) => new Promise((res, rej) =>
  c.toBlob(b => (b ? res(b) : rej(new Error('Bild konnte nicht erzeugt werden.'))), type, q));

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// PNG mit 300-dpi-Angabe (pHYs-Chunk), damit es in Originalgröße gedruckt wird
async function pngWithDpi(c) {
  const buf = new Uint8Array(await (await canvasBlob(c, 'image/png')).arrayBuffer());
  const ppm = Math.round(EXPORT_DPI / 0.0254);
  const chunk = new Uint8Array(21);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  dv.setUint32(8, ppm);
  dv.setUint32(12, ppm);
  chunk[16] = 1;
  dv.setUint32(17, crc32(chunk.subarray(4, 17)));
  const out = new Uint8Array(buf.length + 21);
  out.set(buf.subarray(0, 33));     // Signatur + IHDR
  out.set(chunk, 33);
  out.set(buf.subarray(33), 54);
  return new Blob([out], { type: 'image/png' });
}

// Minimales PDF mit einer Seite und einem eingebetteten JPEG
function makePdf(jpeg, pxW, pxH, pageWmm, pageHmm) {
  const W = (pageWmm / 25.4 * 72).toFixed(2);
  const H = (pageHmm / 25.4 * 72).toFixed(2);
  const enc = new TextEncoder();
  const parts = [];
  const offsets = [];
  let len = 0;
  const push = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; };
  const obj = (n, body) => { offsets[n] = len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };

  push('%PDF-1.4\n%âãÏÓ\n');
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
  obj(4, () => {
    push(`<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
    push(jpeg);
    push('\nendstream');
  });
  const content = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
  obj(5, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
  const xref = len;
  push('xref\n0 6\n0000000000 65535 f \n' + offsets.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}

const EXPORTS = {
  pdf: ['A4-PDF', async () => {
    const { page, lay } = await renderA4();
    const jpeg = new Uint8Array(await (await canvasBlob(page, 'image/jpeg', 0.95)).arrayBuffer());
    return [makePdf(jpeg, page.width, page.height, lay.pw, lay.ph), baseName() + '-a4.pdf'];
  }],
  a4png: ['A4-PNG', async () => {
    const { page } = await renderA4();
    return [await pngWithDpi(page), baseName() + '-a4.png'];
  }],
  cover: ['Cover-PNG', async () => {
    const c = await renderExportCover();
    const { tw, th } = coverSize();
    const b = state.bleed;
    return [await pngWithDpi(cropCanvas(c, b, b, tw - 2 * b, th - 2 * b)), baseName() + '-cover.png'];
  }],
  front: ['Vorderseiten-PNG', async () => {
    const c = await renderExportCover();
    const { w: W, h: H, d: D } = state.dims;
    const b = state.bleed;
    return [await pngWithDpi(cropCanvas(c, b + W + D, b, W, H)), baseName() + '-vorderseite.png'];
  }],
};

let exporting = false;

async function runExport(kind) {
  if (exporting) return;
  const [label, fn] = EXPORTS[kind];
  exporting = true;
  const btnExport = document.getElementById('btnExport');
  btnExport.disabled = true;
  const closeBusy = toast(label + ' wird erstellt…', 'busy', 0);
  try {
    await new Promise(r => setTimeout(r, 40)); // Hinweis anzeigen lassen
    const [blob, name] = await fn();
    downloadBlob(blob, name);
    closeBusy();
    toast(`${label} gespeichert: ${name}`, 'ok', 3500);
  } catch (err) {
    console.error(err);
    closeBusy();
    toast('Export fehlgeschlagen: ' + err.message, 'err', 6000);
  } finally {
    exporting = false;
    btnExport.disabled = false;
  }
}

const exportMenu = document.getElementById('exportMenu');
const btnExport = document.getElementById('btnExport');

function closeMenu() {
  exportMenu.hidden = true;
  btnExport.setAttribute('aria-expanded', 'false');
}

btnExport.onclick = e => {
  e.stopPropagation();
  exportMenu.hidden = !exportMenu.hidden;
  btnExport.setAttribute('aria-expanded', String(!exportMenu.hidden));
};
exportMenu.addEventListener('click', e => {
  const b = e.target.closest('[data-export]');
  if (!b) return;
  closeMenu();
  runExport(b.dataset.export);
});
document.addEventListener('click', e => { if (!e.target.closest('.menu-wrap')) closeMenu(); });

/* ---------------------------------------------------------------- Start */

hydrateIcons();
buildAll();
pushHistory();
