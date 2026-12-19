'use strict';

/* ================= helpers ================= */
const $ = (sel, root = document) => root.querySelector(sel);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = n => String(n).padStart(2, '0');
const GRID = 8;
const snap = n => Math.round(n / GRID) * GRID;

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') {
        for (const [sk, sv] of Object.entries(v)) sk.startsWith('--') ? el.style.setProperty(sk, sv) : (el.style[sk] = sv);
      } else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'value') el.value = v;
      else if (typeof v === 'boolean' && k in el) el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}
const ico = (name, cls = '') => h('span', { class: cls, html: I[name] });

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}
function normalizeUrl(u) {
  u = u.trim();
  if (!u) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
  return u;
}

/* ================= storage ================= */
const hasExt = typeof chrome !== 'undefined' && !!(chrome.storage && chrome.storage.local);
const store = {
  async get(key) {
    if (hasExt) return (await chrome.storage.local.get(key))[key];
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : undefined; } catch { return undefined; }
  },
  async set(key, val) {
    if (hasExt) return chrome.storage.local.set({ [key]: val });
    try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* quota */ }
  },
};
const KEY = { state: 'gh:state', bgImage: 'gh:bgimage', wx: 'gh:wx' };

/* ================= icons ================= */
const svg = (p, extra = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${p}</svg>`;
const I = {
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  pencil: svg('<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>'),
  trash: svg('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'),
  sliders: svg('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
  layout: svg('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
  refresh: svg('<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>'),
  pin: svg('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  left: svg('<path d="m15 18-6-6 6-6"/>'),
  right: svg('<path d="m9 18 6-6-6-6"/>'),
  glass: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 13.5 13.5 8.5M8.5 17 17 8.5"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  bookmark: svg('<path d="M6 3h12v18l-6-4-6 4Z"/>'),
  cloud: svg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>'),
  todo: svg('<path d="M11 6h9M11 12h9M11 18h9"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>'),
  note: svg('<path d="M5 3h10l4 4v14H5Z"/><path d="M9 11h6M9 15h6"/>'),
  calendar: svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  map: svg('<path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2Z"/><path d="M9 4v14M15 6v14"/>'),
  external: svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  image: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'),
  link: svg('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  download: svg('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),
  upload: svg('<path d="M12 15V3M7 8l5-5 5 5M5 21h14"/>'),
  moon: svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  play: svg('<path d="M7 4.8v14.4a1 1 0 0 0 1.53.85l11.2-7.2a1 1 0 0 0 0-1.7L8.53 3.95A1 1 0 0 0 7 4.8Z" fill="currentColor" stroke="none"/>'),
  pause: svg('<rect x="6" y="4" width="4" height="16" rx="1.2" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1.2" fill="currentColor" stroke="none"/>'),
  next: svg('<path d="M5 5.2v13.6a.8.8 0 0 0 1.24.67L16 13l-9.76-6.47A.8.8 0 0 0 5 5.2Z" fill="currentColor" stroke="none"/><path d="M19 5v14" stroke-width="2.4"/>'),
  prev: svg('<path d="M19 5.2v13.6a.8.8 0 0 1-1.24.67L8 13l9.76-6.47A.8.8 0 0 1 19 5.2Z" fill="currentColor" stroke="none"/><path d="M5 5v14" stroke-width="2.4"/>'),
  reset: svg('<path d="M3 12a9 9 0 1 0 2.64-6.36L3 8"/><path d="M3 3v5h5"/>'),
  timer: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/>'),
  history: svg('<path d="M3 12a9 9 0 1 0 2.64-6.36L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>'),
  music: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>'),
  resize: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M20 9v5a6 6 0 0 1-6 6H9"/></svg>',
};

/* weather glyphs */
const CLOUD_HI = 'M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24';
const WX = {
  sun: svg('<circle class="sun-c" cx="12" cy="12" r="4"/><path class="sun-c" d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
  moon: svg('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'),
  partly: svg('<path class="sun-c" d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M19.07 4.93l-1.41 1.41M15.95 12.65a4 4 0 0 0-5.93-4.13"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>'),
  cloud: svg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>'),
  fog: svg(`<path d="${CLOUD_HI}"/><path d="M16 17H7M17 21H9"/>`),
  rain: svg(`<path d="${CLOUD_HI}"/><path class="rain-c" d="M16 14v6M8 14v6M12 16v6"/>`),
  snow: svg(`<path d="${CLOUD_HI}"/><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01"/>`),
  storm: svg(`<path d="M6 16.33A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.97"/><path class="sun-c" d="m13 12-3 5h4l-3 5"/>`),
};
function wmo(code, day = 1) {
  const t = {
    0: ['Clear', day ? 'sun' : 'moon'], 1: ['Mostly clear', day ? 'partly' : 'moon'],
    2: ['Partly cloudy', day ? 'partly' : 'cloud'], 3: ['Overcast', 'cloud'],
    45: ['Fog', 'fog'], 48: ['Rime fog', 'fog'],
    51: ['Light drizzle', 'rain'], 53: ['Drizzle', 'rain'], 55: ['Heavy drizzle', 'rain'],
    56: ['Freezing drizzle', 'rain'], 57: ['Freezing drizzle', 'rain'],
    61: ['Light rain', 'rain'], 63: ['Rain', 'rain'], 65: ['Heavy rain', 'rain'],
    66: ['Freezing rain', 'rain'], 67: ['Freezing rain', 'rain'],
    71: ['Light snow', 'snow'], 73: ['Snow', 'snow'], 75: ['Heavy snow', 'snow'], 77: ['Snow grains', 'snow'],
    80: ['Showers', 'rain'], 81: ['Showers', 'rain'], 82: ['Heavy showers', 'rain'],
    85: ['Snow showers', 'snow'], 86: ['Snow showers', 'snow'],
    95: ['Thunderstorm', 'storm'], 96: ['Storm & hail', 'storm'], 99: ['Storm & hail', 'storm'],
  }[code] || ['—', 'cloud'];
  return { label: t[0], icon: WX[t[1]] };
}

/* ================= backgrounds ================= */
const unsplash = (id, w = 2560) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;
const MESH_FALLBACK =
  'radial-gradient(at 18% 22%, #6a4bd8 0, transparent 52%), radial-gradient(at 82% 12%, #1f9dff 0, transparent 46%), radial-gradient(at 72% 84%, #14c9a0 0, transparent 50%), radial-gradient(at 8% 92%, #ff5f9e 0, transparent 44%), #0b1026';
const BG_PRESETS = [
  { id: 'valley', label: 'Valley', photo: 'photo-1506744038136-46273834b3fb' },
  { id: 'lake', label: 'Lake', photo: 'photo-1501785888041-af3ef285b470' },
  { id: 'mist', label: 'Mist', photo: 'photo-1470071459604-3b5ec3a7fe05' },
  { id: 'stars', label: 'Stars', photo: 'photo-1419242902214-272b3f66ee7a' },
  { id: 'coast', label: 'Coast', photo: 'photo-1507525428034-b723cf961d3e' },
  { id: 'aurora', label: 'Aurora', css: MESH_FALLBACK },
  { id: 'dusk', label: 'Dusk', css: 'radial-gradient(at 20% 15%, #ff8a5b 0, transparent 50%), radial-gradient(at 85% 25%, #c850c0 0, transparent 50%), radial-gradient(at 50% 95%, #4158d0 0, transparent 60%), #1a1030' },
  { id: 'ocean', label: 'Ocean', css: 'radial-gradient(at 10% 10%, #00c6fb 0, transparent 50%), radial-gradient(at 90% 30%, #005bea 0, transparent 55%), radial-gradient(at 40% 90%, #0fd9b5 0, transparent 50%), #04142e' },
  { id: 'midnight', label: 'Midnight', css: 'radial-gradient(at 25% 20%, #2b3a67 0, transparent 55%), radial-gradient(at 80% 80%, #3d1e6d 0, transparent 55%), #080b16' },
];

/* ================= state ================= */
const DEFAULT_SETTINGS = {
  bg: { kind: 'preset', id: 'valley' },
  dim: 0.16, blur: 20, tint: 0.14, radius: 22, accent: '#9ec5ff',
  name: '', clock24: false, seconds: false, units: 'c', weekStart: 1,
  location: null,
};

let state;
let editMode = false;
let maxZ = 1;
const mounted = new Map(); // id -> { el, body, cleanup }
const overlays = [];       // close fns, topmost last

let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => store.set(KEY.state, state), 200);
}
addEventListener('pagehide', () => { clearTimeout(saveTimer); store.set(KEY.state, state); });

const byId = id => state.widgets.find(w => w.id === id);

/* ================= widget registry ================= */
const WIDGETS = {
  clock: { name: 'Clock', desc: 'Time, date and a greeting', icon: 'clock', size: [520, 190], min: [200, 90], bare: true, render: renderClock },
  search: { name: 'Search', desc: 'Your default search engine', icon: 'search', size: [620, 60], min: [260, 48], render: renderSearch },
  bookmarks: { name: 'Bookmarks', desc: 'Quick links in groups', icon: 'bookmark', size: [760, 236], min: [220, 150], render: renderBookmarks, init: defaultBookmarks },
  weather: { name: 'Weather', desc: 'Now and 5-day forecast', icon: 'cloud', size: [300, 260], min: [200, 130], render: renderWeather },
  todo: { name: 'Tasks', desc: 'A simple to-do list', icon: 'todo', size: [300, 330], min: [200, 170], render: renderTodo, init: () => ({ items: [] }) },
  notes: { name: 'Notes', desc: 'A scratchpad that autosaves', icon: 'note', size: [300, 230], min: [180, 130], render: renderNotes, init: () => ({ text: '' }) },
  calendar: { name: 'Calendar', desc: 'Month at a glance', icon: 'calendar', size: [300, 290], min: [220, 230], render: renderCalendar },
  map: { name: 'Map', desc: 'OpenStreetMap around you', icon: 'map', size: [380, 280], min: [200, 160], render: renderMap, init: () => ({ span: 0.06, dark: true }) },
  pomodoro: { name: 'Pomodoro', desc: 'Focus timer with breaks', icon: 'timer', size: [300, 320], min: [220, 230], render: renderPomodoro },
  recent: { name: 'Recently visited', desc: 'History and top sites', icon: 'history', size: [320, 360], min: [220, 180], render: renderRecent, init: () => ({ view: 'recent' }) },
  music: { name: 'Music', desc: 'Spotify, YouTube, Yandex Music', icon: 'music', size: [400, 184], min: [280, 150], render: renderMusic },
};

function makeWidget(type, x, y, size) {
  const def = WIDGETS[type];
  const [w, hgt] = size || def.size;
  return { id: uid(), type, x: Math.round(x), y: Math.round(y), w, h: hgt, z: 1, glass: !def.bare, data: def.init ? def.init() : {} };
}

/* ---------- preset layouts ---------- */
// Each preset is computed from the viewport so it fits any screen size.
const M = 28, G = 16, SIDE = 300;
const slot = (type, x, y, w, h, opts = {}) => ({ type, x, y, w, h, ...opts });

const LAYOUTS = [
  {
    id: 'classic', name: 'Classic', desc: 'Everything at a glance',
    build(W, H) {
      const cx = W / 2, center = Math.min(760, W - 2 * (M + SIDE + 24)), sw = Math.min(620, center);
      const top = Math.max(36, Math.round(H * 0.13));
      return [
        slot('clock', cx - 260, top, 520, 190),
        slot('search', cx - sw / 2, top + 206, sw, 60),
        slot('bookmarks', cx - center / 2, top + 296, center, 236),
        slot('weather', M, M, SIDE, 260),
        slot('calendar', M, M + 260 + G, SIDE, 290),
        slot('todo', W - M - SIDE, M, SIDE, 330),
        slot('notes', W - M - SIDE, M + 330 + G, SIDE, 230),
      ];
    },
  },
  {
    id: 'minimal', name: 'Minimal', desc: 'Clock, search and a row of links',
    build(W, H) {
      const cx = W / 2, cw = Math.min(640, W - 2 * M), sw = Math.min(560, W - 2 * M), bw = Math.min(600, W - 2 * M);
      const top = Math.round(H * 0.22);
      return [
        slot('clock', cx - cw / 2, top, cw, 230),
        slot('search', cx - sw / 2, top + 250, sw, 60),
        slot('bookmarks', cx - bw / 2, top + 334, bw, 156),
      ];
    },
  },
  {
    id: 'focus', name: 'Deep focus', desc: 'Pomodoro front and center',
    build(W, H) {
      const cx = W / 2, A = H - 2 * M, notesH = Math.min(320, A - 200);
      return [
        slot('clock', cx - 200, M, 400, 120),
        slot('pomodoro', cx - 190, M + 136, 380, Math.min(420, A - 136)),
        slot('todo', M, M, 320, Math.min(600, A)),
        slot('notes', W - M - 320, M, 320, notesH),
        slot('music', W - M - 320, M + notesH + G, 320, 184),
      ];
    },
  },
  {
    id: 'dashboard', name: 'Dashboard', desc: 'Three tidy columns, every widget',
    build(W, H) {
      const cw = Math.floor((W - 2 * M - 2 * G) / 3), A = H - 2 * M;
      const k = Math.min(1, A / 804); // designed for a ~860px-tall window, shrink on shorter ones
      // Stack widgets down a column; the last one takes the remaining height.
      const column = (i, items, reserve = 0) => {
        let y = M;
        return items.map(([type, hgt, opts], n) => {
          const min = WIDGETS[type].min[1];
          const size = n === items.length - 1 ? Math.max(min, M + A - reserve - y) : Math.max(min, Math.round(hgt * k));
          const s = slot(type, M + i * (cw + G), y, cw, size, opts);
          y += size + G;
          return s;
        });
      };
      return [
        ...column(0, [['clock', 150, { glass: true }], ['weather', 250], ['calendar']]),
        ...column(1, [['search', 60], ['bookmarks', 260], ['todo']]),
        ...column(2, [['pomodoro', 300], ['music', 184], ['recent']], 56), // leave room for the dock
      ];
    },
  },
  {
    id: 'planner', name: 'Planner', desc: 'Calendar, tasks and notes side by side',
    build(W, H) {
      const lw = 420, A = H - 2 * M, cw = Math.floor((W - 2 * M - lw - 2 * G) / 2);
      const x1 = M + lw + G, x2 = x1 + cw + G, notesH = Math.round((A - G) * 0.58);
      return [
        slot('clock', M, M, lw, 150),
        slot('search', M, M + 166, lw, 60),
        slot('calendar', M, M + 242, lw, A - 242),
        slot('todo', x1, M, cw, A),
        slot('notes', x2, M, cw, notesH),
        slot('weather', x2, M + notesH + G, cw, A - notesH - G - 56), // leave room for the dock
      ];
    },
  },
  {
    id: 'chill', name: 'Chill', desc: 'Music, weather and where you’ve been',
    build(W, H) {
      const cx = W / 2, mw = Math.min(520, W - 2 * (M + SIDE + 24));
      const top = Math.max(36, Math.round(H * 0.12));
      return [
        slot('clock', cx - 260, top, 520, 190),
        slot('search', cx - mw / 2, top + 206, mw, 60),
        slot('music', cx - mw / 2, top + 290, mw, 190),
        slot('weather', M, M, SIDE, 260),
        slot('map', M, M + 260 + G, SIDE, 280),
        slot('recent', W - M - SIDE, M, SIDE, Math.min(440, H - 2 * M)),
      ];
    },
  },
];

// Build a preset's widgets. Content (bookmarks, tasks, notes…) is taken from `pool` by type;
// whatever isn't used stays in `pool` for the caller.
function buildLayout(id, pool = []) {
  const preset = LAYOUTS.find(l => l.id === id) || LAYOUTS[0];
  return preset.build(innerWidth, innerHeight).map(s => {
    const def = WIDGETS[s.type];
    const w = makeWidget(s.type, s.x, s.y, [Math.max(def.min[0], Math.round(s.w)), Math.max(def.min[1], Math.round(s.h))]);
    const i = pool.findIndex(o => o.type === s.type);
    if (i >= 0) w.data = pool.splice(i, 1)[0].data;
    if (s.glass != null) w.glass = s.glass;
    return w;
  });
}
const defaultLayout = () => buildLayout('classic');

function applyLayout(id) {
  const prev = { widgets: state.widgets, layout: state.layout, stash: state.stash };
  // Current widgets first, then content set aside by earlier layout switches.
  const pool = [...state.widgets, ...Object.entries(state.stash || {}).map(([type, data]) => ({ type, data }))];
  state.widgets = buildLayout(id, pool);
  // Keep content of widgets this layout doesn't show, so switching back restores it.
  state.stash = {};
  for (const o of pool) if (o.data && Object.keys(o.data).length && !(o.type in state.stash)) state.stash[o.type] = o.data;
  state.layout = id;
  save();
  remountAll();
  toast(`${LAYOUTS.find(l => l.id === id).name} layout applied`, {
    label: 'Undo',
    run: () => { Object.assign(state, prev); save(); remountAll(); },
  });
}

function layoutThumb(preset) {
  const W = 1440, H = 900;
  const thumb = h('div', { class: 'lt-thumb', style: { background: $('#bg').style.background || MESH_FALLBACK } });
  for (const s of preset.build(W, H)) {
    const bare = WIDGETS[s.type].bare && !s.glass;
    thumb.append(h('i', {
      class: 'lt-box' + (bare ? ' bare' : ''),
      style: { left: (s.x / W) * 100 + '%', top: (s.y / H) * 100 + '%', width: (s.w / W) * 100 + '%', height: (s.h / H) * 100 + '%' },
    }));
  }
  return thumb;
}

function openLayouts() {
  const close = modal({
    title: 'Layouts',
    wide: true,
    body: [
      h('p', { class: 'muted lt-note' }, 'Your bookmarks, tasks and notes come along to whichever layout you pick.'),
      h('div', { class: 'layouts' }, LAYOUTS.map(p =>
        h('button', { type: 'button', class: 'lt-card' + (state.layout === p.id ? ' active' : ''), onclick: () => { close(); applyLayout(p.id); } },
          layoutThumb(p),
          h('span', { class: 'lt-meta' }, h('b', {}, p.name), h('small', {}, p.desc))))),
    ],
    actions: [{ label: 'Close', run: c => c() }],
  });
}

function defaultBookmarks() {
  const L = (title, url) => ({ id: uid(), title, url });
  const fav = { id: uid(), name: 'Favorites', links: [
    L('Gmail', 'https://mail.google.com'), L('YouTube', 'https://www.youtube.com'), L('GitHub', 'https://github.com'),
    L('Claude', 'https://claude.ai'), L('Reddit', 'https://www.reddit.com'), L('Wikipedia', 'https://www.wikipedia.org'),
    L('Maps', 'https://maps.google.com'), L('Drive', 'https://drive.google.com'),
  ] };
  const work = { id: uid(), name: 'Work', links: [
    L('Calendar', 'https://calendar.google.com'), L('Docs', 'https://docs.google.com'),
    L('Notion', 'https://www.notion.so'), L('Figma', 'https://www.figma.com'),
  ] };
  return { groups: [fav, work], active: fav.id };
}

/* ================= boot ================= */
init();

async function init() {
  const saved = await store.get(KEY.state);
  state = saved && Array.isArray(saved.widgets) ? saved : { widgets: defaultLayout() };
  state.settings = { ...DEFAULT_SETTINGS, ...(state.settings || {}) };
  state.layout ||= 'classic';
  maxZ = Math.max(1, ...state.widgets.map(w => w.z || 1));
  await pomo.load();

  applySettings();
  applyBackground();
  buildChrome();
  state.widgets.forEach((w, i) => mountWidget(w, i));
  if (!saved) save();

  requestAnimationFrame(() => document.body.classList.add('ready'));
  addEventListener('resize', () => mounted.forEach(({ el }, id) => place(el, byId(id))));
  addEventListener('keydown', onKey);
}

function onKey(e) {
  if (e.key === 'Escape') {
    if (overlays.length) overlays[overlays.length - 1]();
    else if (editMode) setEdit(false);
    return;
  }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if (e.key === '/' && !typing && !overlays.length) {
    const s = $('.search-input');
    if (s) { e.preventDefault(); s.focus(); }
  }
}

function applySettings() {
  const s = state.settings;
  const vars = {
    '--dim': String(s.dim), '--blur': s.blur + 'px', '--tint': String(s.tint),
    '--radius': s.radius + 'px', '--accent': s.accent,
  };
  for (const k in vars) document.documentElement.style.setProperty(k, vars[k]);
  try { localStorage.setItem('gh:vars', JSON.stringify(vars)); } catch { /* ignore */ }
}

async function applyBackground() {
  const s = state.settings.bg;
  let css = null, imgUrl = null;
  if (s.kind === 'upload') {
    imgUrl = await store.get(KEY.bgImage);
  } else if (s.kind === 'url') {
    imgUrl = s.url;
  } else {
    const p = BG_PRESETS.find(p => p.id === s.id) || BG_PRESETS[0];
    if (p.photo) imgUrl = unsplash(p.photo); else css = p.css;
  }
  const bg = $('#bg');
  const commit = value => {
    bg.style.background = value;
    bg.classList.remove('swap');
    // don't cache huge data URLs twice if storage is tight — failure is harmless
    try { localStorage.setItem('gh:bgcache', value); } catch { localStorage.removeItem('gh:bgcache'); }
  };
  if (!imgUrl) return commit(css || MESH_FALLBACK);
  const value = `url("${imgUrl.replace(/["\\\n]/g, '')}") center / cover no-repeat, ${MESH_FALLBACK}`;
  const img = new Image();
  img.onload = () => commit(value);
  img.onerror = () => { commit(MESH_FALLBACK); toast('Couldn’t load that background image'); };
  img.src = imgUrl;
}

/* ================= chrome: dock, edit bar, guides ================= */
let editBtn, guideV, guideH;
function buildChrome() {
  editBtn = h('button', { class: 'icon-btn', title: 'Edit layout', 'aria-label': 'Edit layout', html: I.layout, onclick: () => setEdit(!editMode) });
  document.body.append(
    h('nav', { class: 'dock' },
      h('button', { class: 'icon-btn', title: 'Add widget', 'aria-label': 'Add widget', html: I.plus, onclick: openPicker }),
      editBtn,
      h('button', { class: 'icon-btn', title: 'Customize', 'aria-label': 'Customize', html: I.sliders, onclick: toggleSettings }),
    ),
    h('div', { class: 'editbar' },
      h('span', { class: 'hint' }, 'Drag to move · drag the corner to resize'),
      h('button', { class: 'btn', onclick: openLayouts }, ico('layout'), 'Layouts'),
      h('button', { class: 'btn', onclick: openPicker }, ico('plus'), 'Add widget'),
      h('button', { class: 'btn primary', onclick: () => setEdit(false) }, 'Done'),
    ),
    guideV = h('div', { class: 'guide v' }),
    guideH = h('div', { class: 'guide h' }),
  );
}

function setEdit(on) {
  editMode = on;
  document.body.classList.toggle('editing', on);
  editBtn.classList.toggle('active', on);
  if (on) document.activeElement?.blur();
}

/* ================= widgets: mount / place / drag ================= */
function mountWidget(w, i = 0) {
  const def = WIDGETS[w.type];
  if (!def) return;
  const body = h('div', { class: 'w-body' });
  const glassBtn = h('button', { class: 'w-tool' + (w.glass ? ' on' : ''), title: 'Toggle glass', html: I.glass });
  const el = h('section', { class: `widget w-${w.type}${w.glass ? ' glass' : ''}`, style: { '--i': i }, 'aria-label': def.name },
    body,
    h('div', { class: 'w-shield' }),
    h('div', { class: 'w-tools' },
      glassBtn,
      h('button', { class: 'w-tool del', title: 'Remove', html: I.x, onclick: () => removeWidget(w) }),
    ),
    h('div', { class: 'w-resize', html: I.resize }),
  );
  glassBtn.addEventListener('click', () => {
    w.glass = !w.glass;
    el.classList.toggle('glass', w.glass);
    glassBtn.classList.toggle('on', w.glass);
    save();
  });
  place(el, w);
  $('#board').append(el);
  const m = { el, body, cleanup: null };
  mounted.set(w.id, m);
  m.cleanup = def.render(body, w, ctxFor(w)) || null;
  attachDrag(el, w);
  return el;
}

function ctxFor(w) {
  return { save, rerender: () => rerender(w) };
}

function rerender(w) {
  const m = mounted.get(w.id);
  if (!m) return;
  m.cleanup?.();
  m.body.replaceChildren();
  m.body.className = 'w-body';
  m.cleanup = WIDGETS[w.type].render(m.body, w, ctxFor(w)) || null;
}
const rerenderType = type => state.widgets.filter(w => w.type === type).forEach(rerender);

function remountAll() {
  mounted.forEach(m => { m.cleanup?.(); m.el.remove(); });
  mounted.clear();
  maxZ = Math.max(1, ...state.widgets.map(w => w.z || 1));
  state.widgets.forEach((w, i) => mountWidget(w, i));
}

function place(el, w) {
  const W = innerWidth, H = innerHeight;
  const ww = Math.min(w.w, W), hh = Math.min(w.h, H);
  Object.assign(el.style, {
    left: clamp(w.x, 0, W - ww) + 'px', top: clamp(w.y, 0, H - hh) + 'px',
    width: ww + 'px', height: hh + 'px', zIndex: w.z || 1,
  });
}

function snapTargets(self, axis) {
  const size = axis === 'x' ? innerWidth : innerHeight;
  const t = [size / 2];
  for (const o of state.widgets) {
    if (o === self) continue;
    const p = axis === 'x' ? o.x : o.y, s = axis === 'x' ? o.w : o.h;
    t.push(p, p + s, p + s / 2);
  }
  return t;
}
function snapAxis(pos, size, targets, limit = 7) {
  let best = null;
  for (const t of targets) {
    for (const off of [0, size / 2, size]) {
      const d = Math.abs(pos + off - t);
      if (d < limit && (!best || d < best.d)) best = { d, pos: Math.round(t - off), line: t };
    }
  }
  return best;
}

function attachDrag(el, w) {
  el.addEventListener('pointerdown', e => {
    if (!editMode || e.button !== 0) return;
    const resizing = !!e.target.closest('.w-resize');
    if (!resizing && !e.target.closest('.w-shield')) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    w.z = ++maxZ;
    el.style.zIndex = w.z;
    const def = WIDGETS[w.type];
    const sx = e.clientX, sy = e.clientY;
    const ox = parseFloat(el.style.left), oy = parseFloat(el.style.top), ow = w.w, oh = w.h;
    const tx = snapTargets(w, 'x'), ty = snapTargets(w, 'y');
    el.classList.add(resizing ? 'resizing' : 'dragging');

    const move = ev => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (resizing) {
        w.w = clamp(snap(ow + dx), def.min[0], innerWidth - w.x);
        w.h = clamp(snap(oh + dy), def.min[1], innerHeight - w.y);
      } else {
        const rx = clamp(ox + dx, 0, innerWidth - w.w), ry = clamp(oy + dy, 0, innerHeight - w.h);
        const bx = snapAxis(rx, w.w, tx), by = snapAxis(ry, w.h, ty);
        w.x = bx ? bx.pos : snap(rx);
        w.y = by ? by.pos : snap(ry);
        showGuide(guideV, bx && { left: bx.line + 'px' });
        showGuide(guideH, by && { top: by.line + 'px' });
      }
      place(el, w);
    };
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.classList.remove('dragging', 'resizing');
      showGuide(guideV, null);
      showGuide(guideH, null);
      save();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  });
}
function showGuide(g, pos) {
  g.classList.toggle('show', !!pos);
  if (pos) Object.assign(g.style, pos);
}

function addWidget(type) {
  const def = WIDGETS[type];
  const [ww, hh] = def.size;
  const w = makeWidget(type, snap((innerWidth - ww) / 2), snap((innerHeight - hh) / 2));
  // nudge so stacked additions don't sit exactly on top of each other
  while (state.widgets.some(o => o.x === w.x && o.y === w.y)) { w.x += 24; w.y += 24; }
  w.z = ++maxZ;
  state.widgets.push(w);
  mountWidget(w);
  save();
  if (!editMode) setEdit(true);
}

function removeWidget(w) {
  const idx = state.widgets.indexOf(w);
  if (idx < 0) return;
  state.widgets.splice(idx, 1);
  const m = mounted.get(w.id);
  mounted.delete(w.id);
  m.cleanup?.();
  m.el.classList.add('leaving');
  setTimeout(() => m.el.remove(), 260);
  save();
  toast(`${WIDGETS[w.type].name} removed`, {
    label: 'Undo',
    run: () => { state.widgets.splice(idx, 0, w); mountWidget(w); save(); },
  });
}

/* ================= widget: clock ================= */
function renderClock(body) {
  const time = h('div', { class: 'clock-time' });
  const date = h('div', { class: 'clock-date' });
  const greet = h('div', { class: 'clock-greet' });
  body.append(h('div', { class: 'clock' }, time, date, greet));
  let last = '';
  const tick = () => {
    const d = new Date(), s = state.settings;
    let hr = d.getHours(), suffix = '';
    if (!s.clock24) { suffix = hr >= 12 ? 'PM' : 'AM'; hr = hr % 12 || 12; }
    const key = `${hr}:${d.getMinutes()}:${s.seconds ? d.getSeconds() : ''}${suffix}`;
    if (key === last) return;
    last = key;
    time.innerHTML = `${s.clock24 ? pad(hr) : hr}<span class="colon">:</span>${pad(d.getMinutes())}` +
      (s.seconds ? `<span class="sec">${pad(d.getSeconds())}</span>` : '') +
      (suffix ? `<span class="ampm">${suffix}</span>` : '');
    date.textContent = d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    const H = d.getHours();
    const part = H < 5 ? 'night' : H < 12 ? 'morning' : H < 17 ? 'afternoon' : H < 22 ? 'evening' : 'night';
    greet.textContent = `Good ${part}${s.name ? ', ' + s.name : ''}`;
  };
  tick();
  const t = setInterval(tick, 1000);
  return () => clearInterval(t);
}

/* ================= widget: search ================= */
function renderSearch(body) {
  const input = h('input', { class: 'search-input', type: 'text', placeholder: 'Search the web or type a URL', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Search' });
  body.append(h('form', { class: 'search', role: 'search', onsubmit: e => { e.preventDefault(); runSearch(input.value); } },
    ico('search', 'search-icon'), input, h('kbd', {}, '/')));
}
function runSearch(q) {
  q = q.trim();
  if (!q) return;
  const looksLikeUrl = /^[a-z][a-z0-9+.-]*:\/\//i.test(q) || (!/\s/.test(q) && /^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(q)) || /^localhost(:\d+)?(\/|$)/.test(q);
  if (looksLikeUrl) { location.href = normalizeUrl(q); return; }
  if (typeof chrome !== 'undefined' && chrome.search?.query) chrome.search.query({ text: q, disposition: 'CURRENT_TAB' });
  else location.href = 'https://www.google.com/search?q=' + encodeURIComponent(q);
}

/* ================= widget: bookmarks ================= */
const favicon = url => `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostOf(url))}&sz=128`;

function renderBookmarks(body, w, ctx) {
  const d = w.data;
  if (!d.groups?.length) Object.assign(d, defaultBookmarks());
  if (!d.groups.some(g => g.id === d.active)) d.active = d.groups[0].id;
  const group = d.groups.find(g => g.id === d.active);
  let dragIdx = null;

  const tabs = h('div', { class: 'bm-tabs', role: 'tablist' },
    d.groups.map(g => {
      const tab = h('button', {
        class: 'bm-tab' + (g.id === d.active ? ' active' : ''), role: 'tab', title: 'Double-click to rename',
        onclick: () => { d.active = g.id; ctx.save(); ctx.rerender(); },
        ondblclick: () => editGroup(g),
        oncontextmenu: e => { e.preventDefault(); editGroup(g); },
      }, g.name);
      // drop a tile onto a tab to move it to that group
      tab.addEventListener('dragover', e => { if (dragIdx != null && g !== group) { e.preventDefault(); tab.classList.add('drop'); } });
      tab.addEventListener('dragleave', () => tab.classList.remove('drop'));
      tab.addEventListener('drop', e => {
        e.preventDefault();
        const [moved] = group.links.splice(dragIdx, 1);
        g.links.push(moved);
        dragIdx = null;
        ctx.save(); ctx.rerender();
      });
      return tab;
    }),
    h('button', { class: 'bm-tab add', title: 'New group', html: I.plus, onclick: () => editGroup() }),
  );

  const grid = h('div', { class: 'bm-grid' },
    group.links.map((l, i) => tile(l, i)),
    h('button', { class: 'bm-tile add', onclick: () => editLink() }, h('span', { class: 'bm-ico', html: I.plus }), h('span', { class: 'bm-label' }, 'Add')),
  );
  body.append(h('div', { class: 'bm' }, tabs, grid));

  function tile(l, i) {
    const img = h('img', { src: favicon(l.url), alt: '', draggable: 'false' });
    img.addEventListener('error', () => img.replaceWith(h('span', { class: 'bm-letter' }, (l.title || hostOf(l.url)).charAt(0).toUpperCase())));
    const a = h('a', { class: 'bm-tile', href: l.url, title: `${l.title}\n${l.url}`, oncontextmenu: e => { e.preventDefault(); editLink(l); } },
      h('span', { class: 'bm-ico' }, img),
      h('span', { class: 'bm-label' }, l.title || hostOf(l.url)),
      h('span', { class: 'bm-edit', role: 'button', title: 'Edit', html: I.pencil, onclick: e => { e.preventDefault(); e.stopPropagation(); editLink(l); } }),
    );
    a.addEventListener('dragstart', e => { dragIdx = i; e.dataTransfer.effectAllowed = 'move'; requestAnimationFrame(() => a.classList.add('ghost')); });
    a.addEventListener('dragend', () => { dragIdx = null; a.classList.remove('ghost'); });
    a.addEventListener('dragover', e => { if (dragIdx != null && dragIdx !== i) { e.preventDefault(); a.classList.add('over'); } });
    a.addEventListener('dragleave', () => a.classList.remove('over'));
    a.addEventListener('drop', e => {
      e.preventDefault();
      const [moved] = group.links.splice(dragIdx, 1);
      group.links.splice(i, 0, moved);
      dragIdx = null;
      ctx.save(); ctx.rerender();
    });
    return a;
  }

  function editLink(l) {
    const title = h('input', { class: 'input', placeholder: 'e.g. YouTube', value: l?.title || '' });
    const url = h('input', { class: 'input', placeholder: 'youtube.com', value: l?.url || '' });
    modal({
      title: l ? 'Edit link' : 'Add link',
      body: [field('URL', url), field('Name', title)],
      focus: l ? title : url,
      actions: [
        l && { label: 'Delete', danger: true, run: close => { group.links.splice(group.links.indexOf(l), 1); ctx.save(); ctx.rerender(); close(); } },
        { label: 'Cancel', run: close => close() },
        { label: 'Save', primary: true, run: close => {
          const u = normalizeUrl(url.value);
          if (!u) return url.focus();
          const t = title.value.trim() || hostOf(u).split('.')[0].replace(/^./, c => c.toUpperCase());
          if (l) Object.assign(l, { title: t, url: u });
          else group.links.push({ id: uid(), title: t, url: u });
          ctx.save(); ctx.rerender(); close();
        } },
      ],
    });
  }

  function editGroup(g) {
    const name = h('input', { class: 'input', placeholder: 'Group name', value: g?.name || '' });
    modal({
      title: g ? 'Edit group' : 'New group',
      body: [field('Name', name)],
      focus: name,
      actions: [
        g && d.groups.length > 1 && { label: 'Delete group', danger: true, run: close => {
          d.groups.splice(d.groups.indexOf(g), 1);
          ctx.save(); ctx.rerender(); close();
        } },
        { label: 'Cancel', run: close => close() },
        { label: g ? 'Save' : 'Create', primary: true, run: close => {
          const n = name.value.trim();
          if (!n) return name.focus();
          if (g) g.name = n;
          else { const ng = { id: uid(), name: n, links: [] }; d.groups.push(ng); d.active = ng.id; }
          ctx.save(); ctx.rerender(); close();
        } },
      ],
    });
  }
}

/* ================= widget: weather ================= */
function locationEmpty(body, text) {
  body.append(h('div', { class: 'empty' },
    ico('pin', 'empty-ico'), h('div', {}, text),
    h('button', { class: 'btn sm', onclick: chooseLocation }, 'Set location')));
}

async function getWeather(loc, force) {
  const unit = state.settings.units;
  const key = `${loc.lat.toFixed(3)},${loc.lon.toFixed(3)},${unit}`;
  const cached = await store.get(KEY.wx);
  if (!force && cached?.key === key && Date.now() - cached.t < 20 * 60e3) return cached.data;
  const u = new URL('https://api.open-meteo.com/v1/forecast');
  const params = {
    latitude: loc.lat, longitude: loc.lon, timezone: 'auto', forecast_days: 6,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    temperature_unit: unit === 'f' ? 'fahrenheit' : 'celsius',
    wind_speed_unit: unit === 'f' ? 'mph' : 'kmh',
  };
  for (const k in params) u.searchParams.set(k, params[k]);
  try {
    const r = await fetch(u);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const data = await r.json();
    store.set(KEY.wx, { key, t: Date.now(), data });
    return data;
  } catch (err) {
    if (cached?.key === key) return cached.data; // offline: show last known
    throw err;
  }
}

function renderWeather(body) {
  const loc = state.settings.location;
  if (!loc) return locationEmpty(body, 'Set a location to see the weather');
  const root = h('div', { class: 'wx' }, h('div', { class: 'empty' }, h('div', { class: 'spin' })));
  body.append(root);
  let alive = true;

  const load = async force => {
    try {
      const data = await getWeather(loc, force);
      if (alive) draw(data);
    } catch {
      if (alive) root.replaceChildren(h('div', { class: 'empty' }, h('div', {}, 'Weather unavailable'),
        h('button', { class: 'btn sm', onclick: () => load(true) }, 'Retry')));
    }
  };
  const draw = data => {
    const c = data.current, dl = data.daily, now = wmo(c.weather_code, c.is_day);
    const unit = state.settings.units === 'f' ? 'mph' : 'km/h';
    root.replaceChildren(
      h('div', { class: 'wx-head' },
        h('span', { class: 'wx-place' }, ico('pin'), h('span', {}, loc.name || 'My location')),
        h('button', { class: 'icon-btn sm', title: 'Refresh', html: I.refresh, onclick: () => load(true) })),
      h('div', { class: 'wx-now' }, h('div', { class: 'wx-icon', html: now.icon }), h('div', { class: 'wx-temp' }, Math.round(c.temperature_2m) + '°')),
      h('div', { class: 'wx-desc' }, now.label, h('span', { class: 'dot' }), `Feels ${Math.round(c.apparent_temperature)}°`),
      h('div', { class: 'wx-meta' },
        `H ${Math.round(dl.temperature_2m_max[0])}°  L ${Math.round(dl.temperature_2m_min[0])}° · ${c.relative_humidity_2m}% · ${Math.round(c.wind_speed_10m)} ${unit}`),
      h('div', { class: 'wx-days' }, dl.time.slice(1, 6).map((t, i) => h('div', { class: 'wx-day' },
        h('span', {}, new Date(t + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' })),
        h('span', { class: 'wx-dicon', html: wmo(dl.weather_code[i + 1]).icon }),
        h('span', { class: 'wx-hl' }, h('b', {}, Math.round(dl.temperature_2m_max[i + 1]) + '°'), ' ', Math.round(dl.temperature_2m_min[i + 1]) + '°'),
      ))),
    );
  };

  load(false);
  const timer = setInterval(() => load(false), 15 * 60e3);
  return () => { alive = false; clearInterval(timer); };
}

function chooseLocation() {
  const input = h('input', { class: 'input', placeholder: 'Search for a city…', 'aria-label': 'City' });
  const results = h('div', { class: 'loc-results' });
  let timer, seq = 0;

  const setLoc = loc => {
    state.settings.location = loc;
    save();
    close();
    rerenderType('weather');
    rerenderType('map');
    if (drawer?.classList.contains('open')) renderSettings();
  };
  const search = async () => {
    const q = input.value.trim(), my = ++seq;
    if (q.length < 2) return results.replaceChildren();
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&format=json`);
      const j = await r.json();
      if (my !== seq) return;
      const list = j.results || [];
      results.replaceChildren(...(list.length ? list.map(p => h('button', {
        type: 'button', class: 'loc-item', onclick: () => setLoc({ lat: p.latitude, lon: p.longitude, name: p.name }),
      }, h('b', {}, p.name), h('span', {}, [p.admin1, p.country].filter(Boolean).join(', ')))) : [h('p', { class: 'muted' }, 'No matches')]));
    } catch {
      results.replaceChildren(h('p', { class: 'muted' }, 'Search failed — check your connection'));
    }
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 280); });

  const useGeo = e => {
    const btn = e.currentTarget;
    if (!navigator.geolocation) return toast('Geolocation isn’t available');
    btn.lastChild.textContent = 'Locating…';
    navigator.geolocation.getCurrentPosition(async pos => {
      const { latitude: lat, longitude: lon } = pos.coords;
      let name = 'My location';
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10`);
        const a = (await r.json()).address || {};
        name = a.city || a.town || a.village || a.municipality || a.county || name;
      } catch { /* keep generic name */ }
      setLoc({ lat, lon, name });
    }, () => { btn.lastChild.textContent = 'Use my current location'; toast('Couldn’t get your location'); }, { timeout: 12000 });
  };

  const close = modal({
    title: 'Location',
    body: [
      h('button', { type: 'button', class: 'btn wide', onclick: useGeo }, ico('pin'), 'Use my current location'),
      h('div', { class: 'or' }, 'or'),
      input, results,
    ],
    focus: input,
    onSubmit: () => results.querySelector('.loc-item')?.click(),
    actions: [{ label: 'Cancel', run: c => c() }],
  });
}

/* ================= widget: tasks ================= */
function renderTodo(body, w, ctx) {
  const d = w.data;
  d.items ||= [];
  const list = h('ul', { class: 'todo-list' });
  const count = h('span', { class: 'w-count' });
  const clearBtn = h('button', { class: 'link-btn', onclick: () => { d.items = d.items.filter(i => !i.done); ctx.save(); draw(); } }, 'Clear done');
  const input = h('input', { class: 'todo-input', placeholder: 'Add a task', maxlength: 300, 'aria-label': 'New task' });
  const form = h('form', { class: 'todo-add', onsubmit: e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    d.items.push({ id: uid(), text, done: false });
    input.value = '';
    ctx.save(); draw();
    list.scrollTop = list.scrollHeight;
  } }, ico('plus'), input);
  body.append(h('div', { class: 'todo' },
    h('div', { class: 'w-head' }, h('span', { class: 'w-title' }, 'Tasks'), count, h('span', { class: 'spacer' }), clearBtn),
    list, form));

  function draw() {
    const left = d.items.filter(i => !i.done).length;
    count.textContent = d.items.length ? `${left} left` : '';
    clearBtn.style.display = d.items.some(i => i.done) ? '' : 'none';
    list.replaceChildren(...(d.items.length ? d.items.map(item => h('li', { class: 'todo-item' + (item.done ? ' done' : '') },
      h('button', { class: 'todo-check', 'aria-label': item.done ? 'Mark not done' : 'Mark done', html: I.check,
        onclick: e => { item.done = !item.done; e.currentTarget.parentElement.classList.toggle('done', item.done); ctx.save(); setTimeout(draw, 250); } }),
      h('span', { class: 'todo-text' }, item.text),
      h('button', { class: 'todo-del', 'aria-label': 'Delete task', html: I.x,
        onclick: () => { d.items.splice(d.items.indexOf(item), 1); ctx.save(); draw(); } }),
    )) : [h('li', { class: 'muted', style: { padding: '8px' } }, 'Nothing to do. Enjoy it.')]));
  }
  draw();
}

/* ================= widget: notes ================= */
function renderNotes(body, w, ctx) {
  const ta = h('textarea', { class: 'notes-area', placeholder: 'Write something…', 'aria-label': 'Notes', value: w.data.text || '' });
  ta.addEventListener('input', () => { w.data.text = ta.value; ctx.save(); });
  body.append(h('div', { class: 'notes' }, h('div', { class: 'w-head' }, h('span', { class: 'w-title' }, 'Notes')), ta));
}

/* ================= widget: calendar ================= */
function renderCalendar(body) {
  let offset = 0;
  const root = h('div', { class: 'cal' });
  body.append(root);
  const draw = () => {
    const now = new Date(), ws = state.settings.weekStart;
    const m = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const first = (m.getDay() - ws + 7) % 7;
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const prevDays = new Date(m.getFullYear(), m.getMonth(), 0).getDate();
    const total = Math.ceil((first + days) / 7) * 7;
    const isThisMonth = offset === 0;
    const cells = [];
    for (let i = 0; i < 7; i++) {
      cells.push(h('div', { class: 'cal-dow' }, new Date(2024, 0, 7 + ((i + ws) % 7)).toLocaleDateString(undefined, { weekday: 'narrow' })));
    }
    for (let i = 0; i < total; i++) {
      const n = i - first + 1;
      const inMonth = n >= 1 && n <= days;
      const label = inMonth ? n : n < 1 ? prevDays + n : n - days;
      cells.push(h('div', { class: 'cal-day' + (inMonth ? '' : ' muted') + (inMonth && isThisMonth && n === now.getDate() ? ' today' : '') }, h('span', {}, label)));
    }
    root.replaceChildren(
      h('div', { class: 'w-head' },
        h('button', { class: 'cal-title', title: 'Back to today', onclick: () => { offset = 0; draw(); } },
          m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })),
        h('span', { class: 'spacer' }),
        h('button', { class: 'cal-nav', 'aria-label': 'Previous month', html: I.left, onclick: () => { offset--; draw(); } }),
        h('button', { class: 'cal-nav', 'aria-label': 'Next month', html: I.right, onclick: () => { offset++; draw(); } })),
      h('div', { class: 'cal-grid', style: { gridTemplateRows: `auto repeat(${total / 7}, 1fr)` } }, cells),
    );
  };
  draw();
  const t = setInterval(draw, 30 * 60e3);
  return () => clearInterval(t);
}

/* ================= widget: map ================= */
function renderMap(body, w, ctx) {
  const loc = state.settings.location;
  if (!loc) return locationEmpty(body, 'Set a location to show the map');
  body.classList.add('flush');
  const d = w.data;
  d.span ??= 0.06;
  const s = d.span;
  const bbox = [loc.lon - s * 1.6, loc.lat - s, loc.lon + s * 1.6, loc.lat + s].map(n => n.toFixed(5)).join(',');
  const zoom = f => { d.span = clamp(d.span * f, 0.002, 20); ctx.save(); ctx.rerender(); };
  body.append(
    h('iframe', {
      class: 'map-frame' + (d.dark ? ' dark' : ''), title: 'Map', loading: 'lazy',
      src: `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${loc.lat},${loc.lon}`,
    }),
    h('div', { class: 'map-bar' },
      h('div', { class: 'map-pill' },
        h('span', { class: 'map-place' }, ico('pin'), h('span', {}, loc.name || 'My location')),
        h('button', { class: 'icon-btn sm', title: 'Show a wider area', html: I.minus, onclick: () => zoom(2) }),
        h('button', { class: 'icon-btn sm', title: 'Show a closer area', html: I.plus, onclick: () => zoom(0.5) }),
        h('button', { class: 'icon-btn sm' + (d.dark ? ' active' : ''), title: 'Dark map', html: I.moon, onclick: () => { d.dark = !d.dark; ctx.save(); ctx.rerender(); } }),
        h('a', { class: 'icon-btn sm', title: 'Open in OpenStreetMap', html: I.external,
          href: `https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lon}#map=12/${loc.lat}/${loc.lon}` }))),
  );
}

/* ================= widget: pomodoro ================= */
// Timer state lives in its own storage key so every open tab (and the background worker) shares it.
const pomo = {
  state: null,
  listeners: new Set(),
  async load() {
    const saved = PomoCore.normalize(await store.get(PomoCore.KEY));
    if (!this.state) this.state = saved; // a click may already have set newer state
    return this.state;
  },
  async set(next) { this.state = next; this.emit(); await store.set(PomoCore.KEY, next); },
  emit() { this.listeners.forEach(fn => fn(this.state)); },
};
if (hasExt) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[PomoCore.KEY]) return;
    const prevDone = pomo.state?.lastDone?.at;
    pomo.state = PomoCore.normalize(changes[PomoCore.KEY].newValue);
    const done = pomo.state.lastDone;
    if (done && done.at !== prevDone && Date.now() - done.at < 5000 && document.visibilityState === 'visible') chime();
    pomo.emit();
  });
}

function chime() {
  try {
    const ac = new AudioContext(), t = ac.currentTime;
    [660, 880, 1046].forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), at = t + i * 0.18;
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.16, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.7);
      o.connect(g).connect(ac.destination);
      o.start(at);
      o.stop(at + 0.75);
    });
    setTimeout(() => ac.close(), 1600);
  } catch { /* audio unavailable */ }
}

function renderPomodoro(body) {
  const R = 45, C = 2 * Math.PI * R;
  const MODES = PomoCore.MODES;
  const ring = h('div', { class: 'pomo-ring', html:
    `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="pomo-track" cx="50" cy="50" r="${R}"/>` +
    `<circle class="pomo-prog" cx="50" cy="50" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg>` });
  const time = h('div', { class: 'pomo-time', role: 'timer' });
  const label = h('div', { class: 'pomo-label' });
  const dots = h('div', { class: 'pomo-dots' });
  ring.append(h('div', { class: 'pomo-center' }, time, label, dots));
  const progEl = ring.querySelector('.pomo-prog');
  const modes = h('div', { class: 'seg sm' }, Object.keys(MODES).map(m =>
    h('button', { onclick: () => commit({ ...p, mode: m, running: false, endAt: 0, remaining: PomoCore.duration(p, m) }) },
      m === 'long' ? 'Long' : MODES[m].label)));
  const playBtn = h('button', { class: 'pomo-play', onclick: toggle });
  const root = h('div', { class: 'pomo' },
    h('div', { class: 'w-head' }, modes, h('span', { class: 'spacer' }),
      h('button', { class: 'icon-btn sm', title: 'Timer settings', 'aria-label': 'Timer settings', html: I.gear, onclick: settings })),
    h('div', { class: 'pomo-main' }, ring),
    h('div', { class: 'pomo-ctrls' },
      h('button', { class: 'icon-btn', title: 'Reset', 'aria-label': 'Reset', html: I.reset, onclick: () => commit({ ...p, running: false, endAt: 0, remaining: PomoCore.duration(p) }) }),
      playBtn,
      h('button', { class: 'icon-btn', title: 'Skip', 'aria-label': 'Skip', html: I.next, onclick: () => commit(PomoCore.advance(p, { counted: false })) })),
  );
  body.append(root);

  let p = pomo.state || PomoCore.defaults();
  let completing = 0, lastRunning = null, ownsTitle = false;

  async function commit(next) {
    await pomo.set(next);
    if (!hasExt) return;
    if (next.running) chrome.alarms.create('pomo', { when: next.endAt });
    else chrome.alarms.clear('pomo');
  }
  function toggle() {
    if (p.running) return commit({ ...p, running: false, remaining: PomoCore.left(p), endAt: 0 });
    const remaining = p.remaining > 0 ? p.remaining : PomoCore.duration(p);
    commit({ ...p, running: true, remaining, endAt: Date.now() + remaining });
  }
  function finish() {
    if (hasExt) {
      // The background alarm normally handles this; nudge it in case the alarm fires late.
      setTimeout(() => chrome.runtime.sendMessage({ type: 'pomo:complete', endAt: p.endAt }).catch(() => {}), 800);
    } else {
      chime();
      pomo.set(PomoCore.advance(p));
    }
  }
  function settings() {
    const num = (v, max) => h('input', { class: 'input', type: 'number', min: 1, max, value: v });
    const f = num(p.durations.focus, 180), s = num(p.durations.short, 60), l = num(p.durations.long, 90), e = num(p.every, 12);
    const auto = h('input', { type: 'checkbox', class: 'switch', checked: p.autoStart });
    modal({
      title: 'Pomodoro',
      body: [
        h('div', { class: 'pomo-form' }, field('Focus (min)', f), field('Break (min)', s), field('Long break (min)', l), field('Long break every', e)),
        h('label', { class: 'set-row' }, h('span', {}, 'Start the next session automatically'), auto),
      ],
      actions: [
        { label: 'Cancel', run: c => c() },
        { label: 'Save', primary: true, run: c => {
          const n = (el, max) => clamp(Math.round(+el.value) || 1, 1, max);
          const next = { ...p, durations: { focus: n(f, 180), short: n(s, 60), long: n(l, 90) }, every: n(e, 12), autoStart: auto.checked };
          if (!next.running) next.remaining = PomoCore.duration(next);
          commit(next);
          c();
        } },
      ],
    });
  }

  function paint() {
    const left = PomoCore.left(p), total = PomoCore.duration(p);
    const secs = Math.ceil(left / 1000);
    const txt = `${pad(Math.floor(secs / 60))}:${pad(secs % 60)}`;
    time.textContent = txt;
    progEl.style.strokeDashoffset = String(C * (1 - clamp(left / total, 0, 1)));
    root.style.setProperty('--pc', MODES[p.mode].color);
    label.textContent = p.mode === 'focus' ? `Focus · ${p.count} today` : MODES[p.mode].label;
    if (dots.childElementCount !== p.every) dots.replaceChildren(...Array.from({ length: p.every }, () => h('i')));
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i < p.count % p.every));
    [...modes.children].forEach((b, i) => b.classList.toggle('on', Object.keys(MODES)[i] === p.mode));
    if (p.running !== lastRunning) {
      lastRunning = p.running;
      playBtn.innerHTML = p.running ? I.pause : I.play;
      playBtn.setAttribute('aria-label', p.running ? 'Pause' : 'Start');
      root.classList.toggle('running', p.running);
    }
    if (p.running) { document.title = `${txt} · ${MODES[p.mode].label}`; ownsTitle = true; }
    else if (ownsTitle) { document.title = 'New Tab'; ownsTitle = false; }
    if (p.running && left === 0 && completing !== p.endAt) { completing = p.endAt; finish(); }
  }

  const listener = s => { p = s; paint(); };
  pomo.listeners.add(listener);
  if (!pomo.state) pomo.load().then(listener); else paint();
  const t = setInterval(() => p.running && paint(), 250);
  return () => {
    clearInterval(t);
    pomo.listeners.delete(listener);
    if (ownsTitle) document.title = 'New Tab';
  };
}

/* ================= widget: recently visited ================= */
const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'short' });
function ago(t) {
  const s = (t - Date.now()) / 1000, a = Math.abs(s);
  if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
  if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
  return rtf.format(Math.round(s / 86400), 'day');
}
function siteIcon(url, title) {
  const img = h('img', { src: favicon(url), alt: '', draggable: 'false' });
  img.addEventListener('error', () => img.replaceWith(h('span', { class: 'bm-letter' }, (title || hostOf(url)).charAt(0).toUpperCase())));
  return img;
}

async function recentItems() {
  const raw = await chrome.history.search({ text: '', startTime: Date.now() - 7 * 864e5, maxResults: 200 });
  const seen = new Set(), out = [];
  for (const it of raw.sort((a, b) => b.lastVisitTime - a.lastVisitTime)) {
    if (!/^https?:/.test(it.url)) continue;
    const key = it.url.split('#')[0];
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ url: it.url, title: it.title, time: it.lastVisitTime });
    if (out.length >= 40) break;
  }
  return out;
}

function renderRecent(body, w, ctx) {
  const d = w.data;
  d.view ||= 'recent';
  const list = h('div', { class: 'rc-list' });
  const seg = h('div', { class: 'seg sm' }, [['recent', 'Recent'], ['top', 'Top sites']].map(([v, l]) =>
    h('button', { class: d.view === v ? 'on' : '', onclick: () => { d.view = v; ctx.save(); ctx.rerender(); } }, l)));
  body.append(h('div', { class: 'rc' },
    h('div', { class: 'w-head' }, h('span', { class: 'w-title' }, 'History'), h('span', { class: 'spacer' }), seg), list));

  const empty = (text, button) => list.replaceChildren(h('div', { class: 'empty' }, ico('history', 'empty-ico'), h('div', {}, text), button));
  if (!hasExt || !chrome.permissions) return empty('Available when installed as an extension');

  const perms = { permissions: ['history', 'topSites'] };
  let alive = true;
  (async () => {
    if (!(await chrome.permissions.contains(perms))) {
      return alive && empty('See the sites you visited recently', h('button', { class: 'btn sm', onclick: async () => {
        const ok = await chrome.permissions.request(perms).catch(() => false);
        ok ? ctx.rerender() : toast('Permission was not granted');
      } }, 'Allow access'));
    }
    if (!chrome.history || !chrome.topSites) return alive && empty('Reload this tab to finish enabling history');
    const items = d.view === 'top'
      ? (await chrome.topSites.get()).map(s => ({ url: s.url, title: s.title }))
      : await recentItems();
    if (!alive) return;
    list.replaceChildren(...(items.length ? items.map(it => h('a', { class: 'rc-item', href: it.url, title: it.url },
      h('span', { class: 'rc-ico' }, siteIcon(it.url, it.title)),
      h('span', { class: 'rc-meta' },
        h('span', { class: 'rc-title' }, it.title || hostOf(it.url)),
        h('span', { class: 'rc-sub' }, hostOf(it.url) + (it.time ? ' · ' + ago(it.time) : ''))),
    )) : [h('p', { class: 'muted', style: { padding: '8px' } }, 'Nothing here yet')]));
  })();
  return () => { alive = false; };
}

/* ================= widget: music ================= */
const SERVICES = [
  { id: 'spotify', name: 'Spotify', url: 'https://open.spotify.com' },
  { id: 'ytmusic', name: 'YouTube Music', url: 'https://music.youtube.com' },
  { id: 'yandex', name: 'Yandex Music', url: 'https://music.yandex.ru' },
  { id: 'youtube', name: 'YouTube', url: 'https://www.youtube.com' },
];
function fmtTime(s) {
  s = Math.max(0, Math.floor(s || 0));
  const hr = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return hr ? `${hr}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

function renderMusic(body) {
  const root = h('div', { class: 'mu' });
  body.append(root);
  const idle = installed => root.replaceChildren(h('div', { class: 'mu-empty' },
    h('div', { class: 'mu-empty-text' }, ico('music', 'mu-empty-ico'),
      h('div', {}, h('b', {}, 'Nothing playing'),
        h('span', {}, installed ? 'Play something in one of these tabs to control it here' : 'Available when installed as an extension'))),
    h('div', { class: 'mu-services' }, SERVICES.map(s =>
      h('a', { class: 'mu-svc', href: s.url, target: '_blank', rel: 'noopener', title: 'Open ' + s.name },
        h('img', { src: favicon(s.url), alt: '' }), h('span', {}, s.name))))));
  if (!hasExt || !chrome.storage.session) return idle(false);

  let players = {}, pinned = null, els = null;

  const list = () => Object.values(players).sort((a, b) => (b.playing - a.playing) || (b.activeAt - a.activeAt));
  const current = () => players[pinned] || list()[0] || null;
  const posOf = p => clamp((p.position || 0) + (p.playing ? (Date.now() - (p.sentAt || Date.now())) / 1000 : 0), 0, p.duration || 0);

  function cmd(p, action, value) {
    chrome.tabs.sendMessage(p.tabId, { type: 'media:cmd', action, value })
      .catch(() => toast('Couldn’t reach that tab — try reloading it'));
    // optimistic update so the button responds instantly
    if (action === 'toggle') { p.position = posOf(p); p.sentAt = Date.now(); p.playing = !p.playing; draw(); }
    if (action === 'seek') { p.position = value; p.sentAt = Date.now(); tickProgress(); }
  }
  function focusTab(p) {
    chrome.tabs.update(p.tabId, { active: true });
    chrome.windows.update(p.windowId, { focused: true });
  }

  function draw() {
    const p = current();
    if (!p) { els = null; return idle(true); }
    const all = list();
    const svc = SERVICES.find(s => s.id === p.site);
    const art = p.artwork ? h('img', { class: 'mu-art', src: p.artwork, alt: '' }) : h('div', { class: 'mu-art ph', html: I.music });
    const bar = h('i'), cur = h('span'), dur = h('span');
    const seekable = p.duration && p.can?.seek;
    const barWrap = h('div', {
      class: 'mu-bar' + (seekable ? ' seekable' : ''),
      onclick: e => {
        if (!seekable) return;
        const r = e.currentTarget.getBoundingClientRect();
        cmd(p, 'seek', clamp((e.clientX - r.left) / r.width, 0, 1) * p.duration);
      },
    }, bar);
    root.replaceChildren(
      h('div', { class: 'mu-bg', style: { backgroundImage: p.artwork ? `url("${p.artwork.replace(/["\\]/g, '')}")` : 'none' } }),
      h('div', { class: 'mu-top' },
        art,
        h('div', { class: 'mu-meta' },
          h('div', { class: 'mu-src-row' },
            h('button', { class: 'mu-src', title: 'Go to this tab', onclick: () => focusTab(p) },
              h('img', { src: favicon(svc?.url || 'https://' + p.site), alt: '' }), svc?.name || 'Player'),
            all.length > 1 && h('button', { class: 'mu-switch', title: 'Switch player', onclick: () => {
              const i = all.indexOf(p);
              pinned = all[(i + 1) % all.length].tabId;
              draw();
            } }, `${all.indexOf(p) + 1}/${all.length}`)),
          h('div', { class: 'mu-title', title: p.title }, p.title),
          h('div', { class: 'mu-artist' }, p.artist || '\u00a0'),
          h('div', { class: 'mu-ctrls' },
            h('button', { class: 'icon-btn', 'aria-label': 'Previous', html: I.prev, disabled: !p.can?.prev, onclick: () => cmd(p, 'prev') }),
            h('button', { class: 'mu-play', 'aria-label': p.playing ? 'Pause' : 'Play', html: p.playing ? I.pause : I.play, onclick: () => cmd(p, 'toggle') }),
            h('button', { class: 'icon-btn', 'aria-label': 'Next', html: I.next, disabled: !p.can?.next, onclick: () => cmd(p, 'next') })))),
      p.duration ? h('div', { class: 'mu-prog' }, barWrap, h('div', { class: 'mu-times' }, cur, dur)) : null,
    );
    root.classList.toggle('playing', !!p.playing);
    els = { p, bar, cur, dur };
    tickProgress();
  }
  function tickProgress() {
    if (!els || !els.p.duration) return;
    const pos = posOf(els.p);
    els.bar.style.width = (pos / els.p.duration) * 100 + '%';
    els.cur.textContent = fmtTime(pos);
    els.dur.textContent = fmtTime(els.p.duration);
  }

  const onChange = (changes, area) => {
    if (area !== 'session' || !changes.players) return;
    players = changes.players.newValue || {};
    if (pinned != null && !players[pinned]) pinned = null;
    draw();
  };
  chrome.storage.onChanged.addListener(onChange);
  chrome.storage.session.get('players').then(r => { players = r.players || {}; draw(); });
  const t = setInterval(tickProgress, 500);
  return () => { clearInterval(t); chrome.storage.onChanged.removeListener(onChange); };
}

/* ================= UI: modal, toast, fields ================= */
function field(label, input) {
  return h('label', { class: 'field' }, h('span', {}, label), input);
}

function modal({ title, body, actions = [], focus, onSubmit, wide }) {
  actions = actions.filter(Boolean);
  const primary = actions.find(a => a.primary);
  const back = h('div', { class: 'modal-back' });
  const form = h('form', {
    class: 'modal' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title,
    onsubmit: e => { e.preventDefault(); if (primary) primary.run(close); else onSubmit?.(); },
  },
    h('h3', {}, title),
    body,
    actions.length ? h('div', { class: 'modal-actions' }, actions.map(a => h('button', {
      type: a.primary ? 'submit' : 'button',
      class: 'btn' + (a.primary ? ' primary' : '') + (a.danger ? ' danger' : ''),
      onclick: a.primary ? null : () => a.run(close),
    }, a.label))) : null,
  );
  back.append(form);
  back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
  document.body.append(back);
  requestAnimationFrame(() => back.classList.add('open'));
  setTimeout(() => (focus || form.querySelector('input, button'))?.focus(), 50);
  overlays.push(close);
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    overlays.splice(overlays.indexOf(close), 1);
    back.classList.remove('open');
    setTimeout(() => back.remove(), 220);
  }
  return close;
}

function toast(msg, action) {
  $('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, h('span', {}, msg),
    action && h('button', { class: 'toast-btn', onclick: () => { action.run(); dismiss(); } }, action.label));
  document.body.append(t);
  requestAnimationFrame(() => t.classList.add('show'));
  const timer = setTimeout(dismiss, action ? 5000 : 2800);
  function dismiss() { clearTimeout(timer); t.classList.remove('show'); setTimeout(() => t.remove(), 300); }
}

function openPicker() {
  const close = modal({
    title: 'Add a widget',
    wide: true,
    body: h('div', { class: 'picker' }, Object.entries(WIDGETS).map(([type, def]) =>
      h('button', { type: 'button', class: 'pick', onclick: () => { close(); addWidget(type); } },
        h('span', { class: 'pick-ico', html: I[def.icon] }), h('b', {}, def.name), h('small', {}, def.desc)))),
    actions: [{ label: 'Close', run: c => c() }],
  });
}

/* ================= settings drawer ================= */
let drawer, drawerBody;

function toggleSettings() {
  drawer?.classList.contains('open') ? closeSettings() : openSettings();
}
function openSettings() {
  if (!drawer) {
    drawer = h('aside', { class: 'drawer', 'aria-label': 'Customize' },
      h('div', { class: 'drawer-head' }, h('h2', {}, 'Customize'),
        h('button', { class: 'icon-btn', 'aria-label': 'Close', html: I.x, onclick: closeSettings })),
      drawerBody = h('div', { class: 'drawer-body' }));
    document.body.append(drawer);
    document.addEventListener('pointerdown', e => {
      if (drawer.classList.contains('open') && !e.target.closest('.drawer, .modal-back, .dock, .toast')) closeSettings();
    });
  }
  renderSettings();
  requestAnimationFrame(() => drawer.classList.add('open'));
  if (!overlays.includes(closeSettings)) overlays.push(closeSettings);
}
function closeSettings() {
  drawer?.classList.remove('open');
  const i = overlays.indexOf(closeSettings);
  if (i >= 0) overlays.splice(i, 1);
}

function renderSettings() {
  const s = state.settings;
  const sec = (title, ...kids) => h('section', { class: 'set-sec' }, h('h4', {}, title), kids);
  const row = (label, control) => h('div', { class: 'set-row' }, h('span', {}, label), control);

  const range = (label, key, min, max, step, fmt, after) => {
    const pct = v => ((v - min) / (max - min)) * 100 + '%';
    const out = h('span', { class: 'range-val' }, fmt(s[key]));
    const inp = h('input', { type: 'range', min, max, step, value: s[key], 'aria-label': label, style: { '--p': pct(s[key]) } });
    inp.addEventListener('input', () => {
      s[key] = +inp.value;
      out.textContent = fmt(s[key]);
      inp.style.setProperty('--p', pct(s[key]));
      applySettings();
      after?.();
      save();
    });
    return h('div', { class: 'set-range' }, h('div', { class: 'set-row' }, h('span', {}, label), out), inp);
  };
  const toggle = (label, key, after) => row(label, h('input', {
    type: 'checkbox', class: 'switch', checked: !!s[key], 'aria-label': label,
    onchange: e => { s[key] = e.target.checked; save(); after?.(); },
  }));
  const seg = (label, key, opts, after) => {
    const wrap = h('div', { class: 'seg', role: 'group', 'aria-label': label });
    const paint = () => [...wrap.children].forEach((b, i) => b.classList.toggle('on', opts[i][0] === s[key]));
    opts.forEach(([v, text]) => wrap.append(h('button', { onclick: () => { s[key] = v; paint(); save(); after?.(); } }, text)));
    paint();
    return row(label, wrap);
  };
  const pctFmt = v => Math.round(v * 100) + '%';
  const pxFmt = v => v + 'px';

  const isBg = p => s.bg.kind === 'preset' && s.bg.id === p.id;
  const setBg = bg => { s.bg = bg; save(); applyBackground(); renderSettings(); };

  const nameInput = h('input', { class: 'input set-input', placeholder: 'Your name', value: s.name, maxlength: 40, 'aria-label': 'Your name' });
  nameInput.addEventListener('input', () => { s.name = nameInput.value.trim(); save(); rerenderType('clock'); });

  drawerBody.replaceChildren(
    sec('Background',
      h('div', { class: 'bg-grid' },
        BG_PRESETS.map(p => h('button', {
          class: 'bg-thumb' + (isBg(p) ? ' active' : ''), title: p.label,
          style: { background: p.photo ? `url("${unsplash(p.photo, 400)}") center / cover` : p.css },
          onclick: () => setBg({ kind: 'preset', id: p.id }),
        }, h('b', {}, p.label))),
        h('button', { class: 'bg-thumb upload' + (s.bg.kind !== 'preset' ? ' active' : ''), title: 'Upload your own', onclick: pickUpload }, ico('image')),
      ),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn', onclick: pickUpload }, ico('upload'), 'Upload image'),
        h('button', { class: 'btn', onclick: askBgUrl }, ico('link'), 'Image URL')),
      range('Dim', 'dim', 0, 0.7, 0.01, pctFmt),
    ),
    sec('Glass',
      range('Blur', 'blur', 0, 40, 1, pxFmt),
      range('Opacity', 'tint', 0, 0.4, 0.01, pctFmt),
      range('Roundness', 'radius', 6, 36, 1, pxFmt),
      row('Accent', h('div', { class: 'swatches' }, ['#9ec5ff', '#b9a6ff', '#ff9ecb', '#ffc978', '#8ff0c1', '#ffffff'].map(c =>
        h('button', { class: 'swatch' + (s.accent === c ? ' active' : ''), style: { background: c }, 'aria-label': 'Accent ' + c,
          onclick: () => { s.accent = c; applySettings(); save(); renderSettings(); } })))),
    ),
    sec('Clock & weather',
      row('Name', nameInput),
      toggle('24-hour clock', 'clock24', () => rerenderType('clock')),
      toggle('Show seconds', 'seconds', () => rerenderType('clock')),
      seg('Temperature', 'units', [['c', '°C'], ['f', '°F']], () => rerenderType('weather')),
      seg('Week starts', 'weekStart', [[1, 'Mon'], [0, 'Sun']], () => rerenderType('calendar')),
      row('Location', h('button', { class: 'btn sm', onclick: chooseLocation }, ico('pin'), s.location?.name || 'Set location')),
    ),
    sec('Layout & data',
      h('button', { class: 'btn wide', onclick: openLayouts }, ico('layout'), 'Choose a layout…'),
      h('button', { class: 'btn wide', onclick: importChromeBookmarks }, ico('bookmark'), 'Import Chrome bookmarks bar'),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn', onclick: exportData }, ico('download'), 'Export'),
        h('button', { class: 'btn', onclick: importData }, ico('upload'), 'Restore')),
      h('button', { class: 'btn wide danger', onclick: resetLayout }, ico('refresh'), 'Reset layout'),
      h('p', { class: 'drawer-foot' }, 'Everything is stored locally in your browser.'),
    ),
  );
}

function pickUpload() {
  const input = h('input', { type: 'file', accept: 'image/*' });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const data = await downscale(file, 2560);
      await store.set(KEY.bgImage, data);
      state.settings.bg = { kind: 'upload' };
      save();
      applyBackground();
      if (drawer?.classList.contains('open')) renderSettings();
    } catch { toast('That image couldn’t be read'); }
  });
  input.click();
}
function downscale(file, max) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const r = Math.min(1, max / Math.max(img.width, img.height));
      const c = h('canvas', { width: Math.round(img.width * r), height: Math.round(img.height * r) });
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(); };
    img.src = url;
  });
}
function askBgUrl() {
  const url = h('input', { class: 'input', placeholder: 'https://…/photo.jpg', value: state.settings.bg.kind === 'url' ? state.settings.bg.url : '' });
  modal({
    title: 'Background from URL',
    body: field('Image URL', url),
    focus: url,
    actions: [
      { label: 'Cancel', run: c => c() },
      { label: 'Apply', primary: true, run: c => {
        const u = normalizeUrl(url.value);
        if (!u) return url.focus();
        state.settings.bg = { kind: 'url', url: u };
        save(); applyBackground(); renderSettings(); c();
      } },
    ],
  });
}

async function importChromeBookmarks() {
  if (typeof chrome === 'undefined' || !chrome.permissions) return toast('Available when installed as an extension');
  const ok = await chrome.permissions.request({ permissions: ['bookmarks'] }).catch(() => false);
  if (!ok) return toast('Bookmarks permission was not granted');
  if (!chrome.bookmarks) return toast('Permission granted — reload this tab and try again');
  const [bar] = await chrome.bookmarks.getSubTree('1');
  const toLink = n => ({ id: uid(), title: n.title || hostOf(n.url), url: n.url });
  const groups = [];
  const loose = (bar.children || []).filter(n => n.url && /^https?:/.test(n.url)).slice(0, 48).map(toLink);
  if (loose.length) groups.push({ id: uid(), name: 'Bookmarks bar', links: loose });
  for (const f of (bar.children || []).filter(n => !n.url).slice(0, 10)) {
    const links = (f.children || []).filter(n => n.url && /^https?:/.test(n.url)).slice(0, 48).map(toLink);
    if (links.length) groups.push({ id: uid(), name: f.title || 'Folder', links });
  }
  if (!groups.length) return toast('Your bookmarks bar is empty');
  let w = state.widgets.find(x => x.type === 'bookmarks');
  if (!w) { addWidget('bookmarks'); w = state.widgets[state.widgets.length - 1]; }
  w.data.groups.push(...groups);
  w.data.active = groups[0].id;
  save();
  rerender(w);
  toast(`Imported ${groups.reduce((n, g) => n + g.links.length, 0)} bookmarks`);
}

function exportData() {
  const blob = new Blob([JSON.stringify({ app: 'glass-home', version: 1, state }, null, 2)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `glass-home-${new Date().toISOString().slice(0, 10)}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function importData() {
  const input = h('input', { type: 'file', accept: 'application/json,.json' });
  input.addEventListener('change', async () => {
    try {
      const parsed = JSON.parse(await input.files[0].text());
      const next = parsed.state || parsed;
      if (!Array.isArray(next.widgets)) throw new Error('bad file');
      state = { ...next, settings: { ...DEFAULT_SETTINGS, ...(next.settings || {}) } };
      save(); applySettings(); applyBackground(); remountAll(); renderSettings();
      toast('Backup restored');
    } catch { toast('That file isn’t a valid backup'); }
  });
  input.click();
}
function resetLayout() {
  modal({
    title: 'Reset layout?',
    body: h('p', { class: 'muted', style: { fontSize: '14px', lineHeight: '1.5' } },
      'Widgets go back to the default positions of your current layout, with fresh contents. Your background and settings stay.'),
    actions: [
      { label: 'Cancel', run: c => c() },
      { label: 'Reset', primary: true, run: c => { state.widgets = buildLayout(state.layout); save(); remountAll(); c(); } },
    ],
  });
}
