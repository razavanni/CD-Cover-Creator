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

const FONTS = [
  'Arial', 'Arial Black', 'Bahnschrift', 'Calibri', 'Cambria', 'Candara', 'Comic Sans MS',
  'Consolas', 'Constantia', 'Courier New', 'Franklin Gothic Medium', 'Georgia', 'Impact',
  'Lucida Console', 'Palatino Linotype', 'Segoe Print', 'Segoe Script', 'Segoe UI',
  'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana',
];

const PRESETS = [
  { id: 'dvd', label: 'Hülle 13,5 × 19 × 1,4 cm (hochkant)', w: 135, h: 190, d: 14 },
  { id: 'quer', label: 'Hülle 19 × 13,5 × 1,4 cm (quer)', w: 190, h: 135, d: 14 },
  { id: 'slim', label: 'Slim-Hülle 13,5 × 19 × 0,7 cm', w: 135, h: 190, d: 7 },
];

const PANEL_LABELS = { front: 'Vorderseite', back: 'Rückseite', spine: 'Rücken', wrap: 'Gesamt' };
const TAB_ORDER = ['front', 'back', 'spine', 'wrap'];

/* ---------------------------------------------------------------- State */

let idCounter = 0;
const newId = () => 'el' + Date.now().toString(36) + (idCounter++).toString(36);

function textEl(props) {
  return Object.assign({
    id: newId(), type: 'text', text: 'Text', x: 0.5, y: 0.5,
    font: 'Arial', size: 24, bold: false, italic: false, color: '#111111',
    align: 'center', lineHeight: 1.2, rotation: 0,
    strokeColor: '#ffffff', strokeWidth: 0, shadow: false, opacity: 1,
  }, props);
}

function imageEl(src, props) {
  return Object.assign({
    id: newId(), type: 'image', src, x: 0.5, y: 0.5, w: 0.5, rotation: 0, opacity: 1,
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
const ui = { tab: 'front', sel: null };

function findEl(id) {
  if (!id) return null;
  for (const [panel, p] of Object.entries(state.panels)) {
    const idx = p.elements.findIndex(e => e.id === id);
    if (idx >= 0) return { panel, el: p.elements[idx], idx };
  }
  return null;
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

function pickImage(cb) {
  const inp = document.getElementById('fileImage');
  inp.value = '';
  inp.onchange = async () => {
    const file = inp.files[0];
    if (!file) return;
    try {
      setStatus('Lade Bild…');
      cb(await loadImageFile(file));
      setStatus('');
    } catch (err) {
      setStatus('');
      alert('Bild konnte nicht geladen werden: ' + err.message);
    }
  };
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
  if (opts.guides) drawGuides(ctx, base, scale, hits, opts.sel);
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

function drawGuides(ctx, base, scale, hits, sel) {
  const { w: W, d: D } = state.dims;
  const b = state.bleed;
  const { tw, th } = coverSize();
  const px = (window.devicePixelRatio || 1) / scale;   // 1 Bildschirmpixel in mm

  ctx.save();
  ctx.setTransform(base);
  if (b > 0) {
    ctx.fillStyle = 'rgba(15,15,15,0.45)';
    ctx.beginPath();
    ctx.rect(0, 0, tw, th);
    ctx.rect(b, b, tw - 2 * b, th - 2 * b);
    ctx.fill('evenodd');
  }
  ctx.lineWidth = px;
  ctx.setLineDash([5 * px, 4 * px]);
  ctx.strokeStyle = 'rgba(255,80,80,0.95)';
  ctx.strokeRect(b, b, tw - 2 * b, th - 2 * b);
  ctx.strokeStyle = 'rgba(60,170,255,0.95)';
  for (const x of [b + W, b + W + D]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, th);
    ctx.stroke();
  }
  ctx.restore();

  const hit = sel && hits.find(h => h.id === sel);
  if (hit) {
    ctx.save();
    ctx.setTransform(hit.m);
    const u = (window.devicePixelRatio || 1) / Math.hypot(hit.m.a, hit.m.b);
    ctx.lineWidth = 1.5 * u;
    ctx.setLineDash([5 * u, 3 * u]);
    ctx.strokeStyle = '#ff9800';
    const p = 3 * u;
    ctx.strokeRect(hit.box.x - p, hit.box.y - p, hit.box.w + 2 * p, hit.box.h + 2 * p);
    ctx.restore();
  }
}

/* -------------------------------------------------------------- Preview */

const canvas = document.getElementById('preview');
const pctx = canvas.getContext('2d');
let lastHits = [];
let lastGeoms = panelGeoms();
let previewScale = 1;
let renderQueued = false;

function layoutPreview() {
  const wrap = document.getElementById('canvasWrap');
  const { tw, th } = coverSize();
  const css = Math.max(0.3, Math.min((wrap.clientWidth - 40) / tw, (wrap.clientHeight - 40) / th));
  const dpr = window.devicePixelRatio || 1;
  const cw = Math.round(tw * css * dpr), ch = Math.round(th * css * dpr);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
    canvas.style.width = cw / dpr + 'px';
    canvas.style.height = ch / dpr + 'px';
  }
  previewScale = cw / tw;
}

function requestRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    layoutPreview();
    const r = renderCover(pctx, previewScale, { guides: true, sel: ui.sel });
    lastHits = r.hits;
    lastGeoms = r.geoms;
  });
}

new ResizeObserver(requestRender).observe(document.getElementById('canvasWrap'));

function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return new DOMPoint((e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height);
}

function hitTest(p) {
  for (let i = lastHits.length - 1; i >= 0; i--) {
    const h = lastHits[i];
    const q = h.m.inverse().transformPoint(p);
    if (q.x >= h.box.x && q.x <= h.box.x + h.box.w && q.y >= h.box.y && q.y <= h.box.y + h.box.h) return h;
  }
  return null;
}

function panelAt(p) {
  for (const k of ['back', 'spine', 'front']) {
    const pg = lastGeoms[k];
    const q = new DOMMatrix().scale(previewScale).multiply(pg.m).inverse().transformPoint(p);
    if (q.x >= 0 && q.x <= pg.w && q.y >= 0 && q.y <= pg.h) return k;
  }
  return 'wrap';
}

let drag = null;

canvas.addEventListener('pointerdown', e => {
  const p = canvasPoint(e);
  const hit = hitTest(p);
  if (hit) {
    const { el } = findEl(hit.id);
    ui.sel = hit.id;
    ui.tab = hit.panel;
    buildPanelUI();
    const pg = lastGeoms[hit.panel];
    const inv = new DOMMatrix().scale(previewScale).multiply(pg.m).inverse();
    drag = { el, pg, inv, start: inv.transformPoint(p), x0: el.x, y0: el.y, moved: false };
    canvas.setPointerCapture(e.pointerId);
  } else {
    ui.sel = null;
    ui.tab = panelAt(p);
    buildPanelUI();
  }
  requestRender();
});

canvas.addEventListener('pointermove', e => {
  const p = canvasPoint(e);
  if (!drag) {
    canvas.style.cursor = hitTest(p) ? 'move' : 'default';
    return;
  }
  const q = drag.inv.transformPoint(p);
  let x = drag.x0 + (q.x - drag.start.x) / drag.pg.w;
  let y = drag.y0 + (q.y - drag.start.y) / drag.pg.h;
  // An der Mitte einrasten (Alt gedrückt = kein Einrasten)
  if (!e.altKey) {
    if (Math.abs(x - 0.5) * drag.pg.w < 1.5) x = 0.5;
    if (Math.abs(y - 0.5) * drag.pg.h < 1.5) y = 0.5;
  }
  drag.el.x = x;
  drag.el.y = y;
  drag.moved = true;
  requestRender();
});

function endDrag() {
  if (!drag) return;
  const moved = drag.moved;
  drag = null;
  if (moved) { buildEditor(); changed(); }
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

document.addEventListener('keydown', e => {
  if (e.target instanceof Element && e.target.closest('input, textarea, select')) return;
  const f = findEl(ui.sel);
  if (!f) return;
  if (e.key === 'Delete') {
    removeEl(f.el.id);
    e.preventDefault();
    return;
  }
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

/* ------------------------------------------------------- UI-Hilfsmittel */

function h(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false && k !== 'checked' && k !== 'selected') continue;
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

const pct = v => Math.round(v * 100) + ' %';

function field(label, ...controls) {
  return h('label', { class: 'field' }, h('span', { class: 'flabel' }, label), h('div', { class: 'fctrl' }, ...controls));
}

function num(obj, key, opts = {}, after) {
  return h('input', {
    type: 'number', min: opts.min, max: opts.max, step: opts.step ?? 1, value: obj[key],
    oninput: e => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v)) { obj[key] = v; after?.(); changed(); }
    },
  });
}

function range(obj, key, { min, max, step }, fmt = v => v) {
  const out = h('span', { class: 'rv' }, fmt(obj[key]));
  const inp = h('input', {
    type: 'range', min, max, step, value: obj[key],
    oninput: e => { obj[key] = parseFloat(e.target.value); out.textContent = fmt(obj[key]); changed(); },
  });
  return [inp, out];
}

function color(obj, key) {
  return h('input', { type: 'color', value: obj[key], oninput: e => { obj[key] = e.target.value; changed(); } });
}

function check(label, obj, key, after) {
  return h('label', { class: 'check' },
    h('input', { type: 'checkbox', checked: !!obj[key], onchange: e => { obj[key] = e.target.checked; after?.(); changed(); } }),
    label);
}

function select(options, cur, onchange) {
  return h('select', { onchange: e => onchange(e.target.value) },
    options.map(([v, l]) => h('option', { value: v, selected: v === cur }, l)));
}

function setStatus(t) { document.getElementById('status').textContent = t; }

/* --------------------------------------------------------- Seitenleiste */

function currentPreset() {
  const { w, h, d } = state.dims;
  return PRESETS.find(p => p.w === w && p.h === h && p.d === d)?.id || 'custom';
}

function buildFormat() {
  const s = state;
  const sec = document.getElementById('format');
  let presetSel;
  const refresh = () => { presetSel.value = currentPreset(); };
  presetSel = select([...PRESETS.map(p => [p.id, p.label]), ['custom', 'Benutzerdefiniert']], currentPreset(), v => {
    const p = PRESETS.find(p => p.id === v);
    if (p) { Object.assign(s.dims, { w: p.w, h: p.h, d: p.d }); buildFormat(); changed(); }
  });
  sec.replaceChildren(
    h('h2', {}, 'Format (Hülle)'),
    field('Vorlage', presetSel),
    h('div', { class: 'row3' },
      field('Breite (mm)', num(s.dims, 'w', { min: 20, max: 400, step: 0.5 }, refresh)),
      field('Höhe (mm)', num(s.dims, 'h', { min: 20, max: 400, step: 0.5 }, refresh)),
      field('Rücken (mm)', num(s.dims, 'd', { min: 0, max: 60, step: 0.5 }, refresh))),
    h('div', { class: 'row2' },
      field('Beschnitt (mm)', num(s, 'bleed', { min: 0, max: 10, step: 0.5 })),
      field('Rückentext', select([['ttb', 'von oben nach unten'], ['btt', 'von unten nach oben']], s.spineDir,
        v => { s.spineDir = v; changed(); }))),
    check('Schnittmarken im A4-Export', s, 'cropMarks'),
    h('p', { class: 'info', id: 'a4info' }),
  );
  updateA4Info();
}

function updateA4Info() {
  const el = document.getElementById('a4info');
  if (!el) return;
  const { w: W, h: H, d: D } = state.dims;
  const lay = a4Layout();
  const f = v => (v / 10).toLocaleString('de-DE', { maximumFractionDigits: 2 });
  let t = `Cover gesamt: ${f(2 * W + D)} × ${f(H)} cm (zzgl. ${state.bleed} mm Beschnitt je Seite). ` +
    `A4-Export: ${lay.orient}, ${lay.arr === 'whole' ? 'am Stück' : 'in 2 Teilen (Rückseite + Rücken / Vorderseite)'}.`;
  if (lay.scale < 1) t += ` ACHTUNG: Passt nicht auf A4 – wird auf ${Math.round(lay.scale * 100)} % verkleinert!`;
  else if (lay.margin < 4) t += ' Hinweis: sehr wenig Rand – evtl. randlos drucken.';
  el.textContent = t;
  el.classList.toggle('warn', lay.scale < 1 || lay.margin < 4);
}

function buildTabs() {
  document.getElementById('tabs').replaceChildren(...TAB_ORDER.map(k =>
    h('button', {
      class: 'tab' + (ui.tab === k ? ' active' : ''),
      onclick: () => { ui.tab = k; ui.sel = null; buildPanelUI(); requestRender(); },
    }, PANEL_LABELS[k])));
}

function buildBg() {
  const bg = state.panels[ui.tab].bg;
  const sec = document.getElementById('panelBg');
  const im = bg.image;
  sec.replaceChildren(
    h('h2', {}, 'Hintergrund – ' + PANEL_LABELS[ui.tab]),
    h('div', { class: 'row2' }, field('Farbe', color(bg, 'color')), check('Transparent (keine Farbe)', bg, 'transparent')),
  );
  if (ui.tab === 'wrap') {
    sec.append(
      h('p', { class: 'info' }, 'Ein Gesamt-Bild läuft über Rückseite, Rücken und Vorderseite. Es ist nur dort sichtbar, wo die einzelnen Seiten keinen eigenen (deckenden) Hintergrund haben.'),
      h('div', { class: 'btnrow' }, h('button', {
        onclick: () => { for (const k of ['back', 'spine', 'front']) state.panels[k].bg.transparent = true; changed(); },
      }, 'Alle Seiten transparent machen')),
    );
  }
  sec.append(h('div', { class: 'btnrow' },
    h('button', { onclick: () => pickImage(src => { bg.image = bgImage(src); buildBg(); changed(); }) }, im ? 'Bild ersetzen…' : 'Hintergrundbild wählen…'),
    im && h('button', { class: 'danger', onclick: () => { bg.image = null; buildBg(); changed(); } }, 'Bild entfernen')));
  if (im) {
    sec.append(
      field('Anpassung', select([['cover', 'Füllen (zuschneiden)'], ['contain', 'Einpassen (ganz sichtbar)'], ['stretch', 'Strecken']], im.fit,
        v => { im.fit = v; changed(); })),
      field('Zoom', ...range(im, 'zoom', { min: 0.2, max: 4, step: 0.01 }, pct)),
      field('Verschieben X', ...range(im, 'ox', { min: -1, max: 1, step: 0.002 }, pct)),
      field('Verschieben Y', ...range(im, 'oy', { min: -1, max: 1, step: 0.002 }, pct)),
      field('Deckkraft', ...range(im, 'opacity', { min: 0, max: 1, step: 0.01 }, pct)),
    );
  }
}

function buildElementList() {
  const p = state.panels[ui.tab];
  const sec = document.getElementById('elements');
  const list = h('ul', { class: 'ellist' });
  const iconBtn = (label, title, fn) => h('button', { title, onclick: e => { e.stopPropagation(); fn(); } }, label);
  // Liste von vorne (oben) nach hinten (unten)
  for (let i = p.elements.length - 1; i >= 0; i--) {
    const el = p.elements[i];
    list.append(h('li', {
      class: el.id === ui.sel ? 'sel' : '',
      onclick: () => { ui.sel = el.id; buildElementList(); buildEditor(); requestRender(); },
    },
      h('span', { class: 'elname' }, el.type === 'text' ? 'T  ' + (el.text.split('\n')[0] || '(leer)') : '▣  Bild'),
      h('span', { class: 'elbtns' },
        iconBtn('▲', 'Nach vorne', () => moveEl(i, 1)),
        iconBtn('▼', 'Nach hinten', () => moveEl(i, -1)),
        iconBtn('✕', 'Löschen', () => removeEl(el.id)))));
  }
  if (!p.elements.length) list.append(h('li', { class: 'empty' }, 'Noch keine Elemente'));
  sec.replaceChildren(
    h('h2', {}, 'Elemente – ' + PANEL_LABELS[ui.tab]),
    h('div', { class: 'btnrow' },
      h('button', { onclick: addText }, '+ Text'),
      h('button', { onclick: addImage }, '+ Bild')),
    list,
  );
}

function buildEditor() {
  const sec = document.getElementById('editor');
  const f = findEl(ui.sel);
  if (!f) {
    sec.replaceChildren(h('p', { class: 'info' },
      'Ein Element in der Liste oder in der Vorschau anklicken, um es zu bearbeiten. Elemente lassen sich in der Vorschau mit der Maus verschieben (rasten in der Mitte ein, Alt verhindert das).'));
    return;
  }
  const el = f.el;
  const parts = [];
  if (el.type === 'text') {
    parts.push(
      h('h2', {}, 'Text bearbeiten'),
      h('textarea', {
        rows: Math.min(14, Math.max(3, el.text.split('\n').length + 1)), value: el.text,
        oninput: e => { el.text = e.target.value; buildElementList(); changed(); },
      }),
      h('div', { class: 'row2' },
        field('Schriftart', select(FONTS.map(x => [x, x]), el.font, v => { el.font = v; changed(); })),
        field('Größe (pt)', num(el, 'size', { min: 1, max: 500, step: 0.5 }))),
      h('div', { class: 'row3' },
        field('Farbe', color(el, 'color')),
        check('Fett', el, 'bold'),
        check('Kursiv', el, 'italic')),
      h('div', { class: 'row2' },
        field('Ausrichtung', select([['left', 'Links'], ['center', 'Zentriert'], ['right', 'Rechts']], el.align, v => { el.align = v; changed(); })),
        check('Schatten', el, 'shadow')),
      field('Zeilenabstand', ...range(el, 'lineHeight', { min: 0.6, max: 3, step: 0.05 }, v => v.toFixed(2))),
      h('div', { class: 'row2' },
        field('Konturfarbe', color(el, 'strokeColor')),
        field('Kontur (pt)', num(el, 'strokeWidth', { min: 0, max: 20, step: 0.25 }))),
    );
  } else {
    parts.push(
      h('h2', {}, 'Bild bearbeiten'),
      h('div', { class: 'btnrow' }, h('button', { onclick: () => pickImage(src => { el.src = src; changed(); }) }, 'Bild ersetzen…')),
      field('Größe (Breite)', ...range(el, 'w', { min: 0.02, max: 2, step: 0.002 }, pct)),
    );
  }
  parts.push(
    field('Position X', ...range(el, 'x', { min: -0.25, max: 1.25, step: 0.001 }, pct)),
    field('Position Y', ...range(el, 'y', { min: -0.25, max: 1.25, step: 0.001 }, pct)),
    field('Drehung', ...range(el, 'rotation', { min: -180, max: 180, step: 1 }, v => v + '°')),
    field('Deckkraft', ...range(el, 'opacity', { min: 0, max: 1, step: 0.01 }, pct)),
    h('div', { class: 'btnrow' },
      h('button', { onclick: () => { el.x = 0.5; buildEditor(); changed(); } }, 'Horizontal zentrieren'),
      h('button', { onclick: () => { el.y = 0.5; buildEditor(); changed(); } }, 'Vertikal zentrieren'),
      h('button', { onclick: () => duplicateEl(f) }, 'Duplizieren'),
      h('button', { class: 'danger', onclick: () => removeEl(el.id) }, 'Löschen')),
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
  buildPanelUI();
  changed();
}

/* ---------------------------------------------------- Speichern / Laden */

let saveTimer = null;

function changed() {
  requestRender();
  updateA4Info();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(autosave, 700);
}

function autosave() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (document.getElementById('status').dataset.autosaveWarn) {
      delete document.getElementById('status').dataset.autosaveWarn;
      setStatus('');
    }
  } catch {
    document.getElementById('status').dataset.autosaveWarn = '1';
    setStatus('Automatisches Speichern nicht möglich (Bilder zu groß) – bitte „Projekt speichern“ nutzen.');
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

document.getElementById('btnSave').onclick = () => {
  downloadBlob(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }), baseName() + '.cdcover.json');
};

document.getElementById('btnOpen').onclick = () => {
  const inp = document.getElementById('fileProject');
  inp.value = '';
  inp.onchange = async () => {
    const file = inp.files[0];
    if (!file) return;
    try {
      state = normalize(JSON.parse(await file.text()));
      ui.sel = null;
      buildAll();
      changed();
    } catch (err) {
      alert('Projekt konnte nicht geladen werden: ' + err.message);
    }
  };
  inp.click();
};

document.getElementById('btnNew').onclick = () => {
  if (!confirm('Neues Projekt beginnen? Nicht gespeicherte Änderungen gehen verloren.')) return;
  state = defaultState();
  ui.sel = null;
  ui.tab = 'front';
  buildAll();
  changed();
};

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

async function runExport(label, fn) {
  const buttons = document.querySelectorAll('header button');
  buttons.forEach(b => (b.disabled = true));
  setStatus(label + ' wird erstellt…');
  try {
    await new Promise(r => setTimeout(r, 30)); // Status anzeigen lassen
    await fn();
    setStatus(label + ' gespeichert.');
  } catch (err) {
    console.error(err);
    setStatus('');
    alert('Export fehlgeschlagen: ' + err.message);
  } finally {
    buttons.forEach(b => (b.disabled = false));
  }
}

document.getElementById('btnPngCover').onclick = () => runExport('Cover-PNG', async () => {
  const c = await renderExportCover();
  const { tw, th } = coverSize();
  const b = state.bleed;
  downloadBlob(await pngWithDpi(cropCanvas(c, b, b, tw - 2 * b, th - 2 * b)), baseName() + '-cover.png');
});

document.getElementById('btnPngFront').onclick = () => runExport('Vorderseiten-PNG', async () => {
  const c = await renderExportCover();
  const { w: W, h: H, d: D } = state.dims;
  const b = state.bleed;
  downloadBlob(await pngWithDpi(cropCanvas(c, b + W + D, b, W, H)), baseName() + '-vorderseite.png');
});

document.getElementById('btnPngA4').onclick = () => runExport('A4-PNG', async () => {
  const { page } = await renderA4();
  downloadBlob(await pngWithDpi(page), baseName() + '-a4.png');
});

document.getElementById('btnPdfA4').onclick = () => runExport('A4-PDF', async () => {
  const { page, lay } = await renderA4();
  const jpeg = new Uint8Array(await (await canvasBlob(page, 'image/jpeg', 0.95)).arrayBuffer());
  downloadBlob(makePdf(jpeg, page.width, page.height, lay.pw, lay.ph), baseName() + '-a4.pdf');
});

/* ---------------------------------------------------------------- Start */

buildAll();
