/* =========================================================
   POCKET CAR — core.js
   상태 · 저장 · 사운드 · 픽셀 스프라이트 · 그리기 도우미
   ========================================================= */

const SCREEN_W = 240, SCREEN_H = 160;
const TILE = 20;                 /* 확대: 16 → 20 (캐릭터가 또렷하게) */
const SPR_W = 32, SPR_H = 20;    /* 차 스프라이트 논리 크기 */
const CAR_PX = 3;                /* 배틀 차량 확대 배율 (2 → 3) */
const PERS_W = 24, PERS_H = 30;  /* 필드 인물 스프라이트 (F1 슈트, 20px 타일 기준) */

/* ---------------- 상태 ---------------- */
const G = {
  mode: 'TITLE',
  mapId: 'town',
  player: { x: 6, y: 7, dir: 'down', moving: null, step: 0 },
  party: [],
  storage: [],
  dex: { seen: {}, caught: {} },
  bag: { credits: 500, keys: { basic: 5, turbo: 0, master: 0 }, items: { booster: 2, tune: 0, fuel: 0 } },
  meta: { sound: true, started: false, badges: 0, champion: false, starter: null, steps: 0, story: {} },
  story: {},
  flags: {},
  dialog: null,
  scene: null,
  toast: null,
  fade: null,
  cam: { x: 0, y: 0 },
  shake: null,
  t: 0,
  loaded: false,
  ui: {},
  transition: null,
};

/* ---------------- 작은 도우미 ---------------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const rndInt = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

function hexToRgb(h) {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function rgbToHex(r, g, b) {
  const f = v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return '#' + f(r) + f(g) + f(b);
}
function shade(hex, f) {
  const [r, g, b] = hexToRgb(hex);
  if (f >= 0) return rgbToHex(lerp(r, 255, f), lerp(g, 255, f), lerp(b, 255, f));
  return rgbToHex(r * (1 + f), g * (1 + f), b * (1 + f));
}
function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}

/* ---------------- 저장 ---------------- */
const SAVE_KEYS = {
  party: 'pocketcar_party',
  storage: 'pocketcar_storage',
  dex: 'pocketcar_dex',
  bag: 'pocketcar_bag',
  pos: 'pocketcar_pos',
  meta: 'pocketcar_meta',
};

function lsGet(k) {
  try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); }
  catch (e) { return null; }
}
function lsSet(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; }
  catch (e) { return false; }
}

function savePart(part) {
  switch (part) {
    case 'party': lsSet(SAVE_KEYS.party, G.party); break;
    case 'storage': lsSet(SAVE_KEYS.storage, G.storage); break;
    case 'dex': lsSet(SAVE_KEYS.dex, G.dex); break;
    case 'bag': lsSet(SAVE_KEYS.bag, G.bag); break;
    case 'pos': lsSet(SAVE_KEYS.pos, { mapId: G.mapId, x: G.player.x, y: G.player.y, dir: G.player.dir }); break;
    case 'meta': G.meta.story = G.story; lsSet(SAVE_KEYS.meta, G.meta); break;
  }
}
function saveAll() { Object.keys(SAVE_KEYS).forEach(savePart); }
function saveStory() { G.meta.story = G.story; savePart('meta'); }

/* 좌표 보정: 확장된 맵(타일 16→20, 지형 재배치)에서도 구 세이브가 깨지지 않게 */
function tileFree(mapId, x, y) {
  const m = MAPS[mapId];
  if (!m) return false;
  if (y < 0 || y >= m.grid.length) return false;
  const row = m.grid[y];
  if (x < 0 || x >= row.length) return false;
  if ('#boSLfhpTw'.includes(row[x])) return false;
  if ((m.npcs || []).some(n => n.x === x && n.y === y)) return false;
  return true;
}
function safeSpawn(mapId) {
  const m = MAPS[mapId] || MAPS.town;
  const s = m.spawn || { x: 1, y: 1, dir: 'down' };
  if (tileFree(mapId, s.x, s.y)) return { x: s.x, y: s.y, dir: s.dir || 'down' };
  for (let r = 0; r < 12; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (tileFree(mapId, s.x + dx, s.y + dy)) return { x: s.x + dx, y: s.y + dy, dir: 'down' };
      }
    }
  }
  return { x: s.x, y: s.y, dir: 'down' };
}

function loadGame() {
  const party = lsGet(SAVE_KEYS.party);
  const storage = lsGet(SAVE_KEYS.storage);
  const dex = lsGet(SAVE_KEYS.dex);
  const bag = lsGet(SAVE_KEYS.bag);
  const pos = lsGet(SAVE_KEYS.pos);
  const meta = lsGet(SAVE_KEYS.meta);

  if (Array.isArray(party)) G.party = party.filter(c => c && CARS_BY_ID[c.id]);
  if (Array.isArray(storage)) G.storage = storage.filter(c => c && CARS_BY_ID[c.id]);
  if (dex && typeof dex === 'object') G.dex = { seen: dex.seen || {}, caught: dex.caught || {} };
  if (bag && typeof bag === 'object') {
    G.bag = {
      credits: typeof bag.credits === 'number' ? bag.credits : 500,
      keys: Object.assign({ basic: 0, turbo: 0, master: 0 }, bag.keys || {}),
      items: Object.assign({ booster: 0, tune: 0, fuel: 0 }, bag.items || {}),
    };
  }
  if (meta && typeof meta === 'object') {
    G.meta = Object.assign({ sound: true, started: false, badges: 0, champion: false, starter: null, steps: 0, story: {} }, meta);
  }
  G.story = (meta && meta.story && typeof meta.story === 'object') ? meta.story : {};

  /* --- 구 세이브 마이그레이션: 배지/챔피언 기록에서 스토리 진행 복원 --- */
  const b = G.meta.badges || 0;
  if (G.meta.champion) {
    ['rival1', 'gang1Done', 'badgeRoute', 'gangSparkDone', 'badgeCircuit', 'gangDozeDone', 'badgeOffroad', 'bossDone', 'champDone', 'ending']
      .forEach(k => { if (!G.story[k]) G.story[k] = true; });
    G.meta.badges = 3;
  } else if (b >= 1) {
    ['rival1', 'gang1Done', 'badgeRoute'].forEach(k => { if (!G.story[k]) G.story[k] = true; });
    if (b >= 2) ['gangSparkDone', 'badgeCircuit'].forEach(k => { if (!G.story[k]) G.story[k] = true; });
    if (b >= 3) ['gangDozeDone', 'badgeOffroad'].forEach(k => { if (!G.story[k]) G.story[k] = true; });
  }

  G.mapId = (pos && MAPS[pos.mapId]) ? pos.mapId : 'town';
  if (pos && MAPS[pos.mapId] && typeof pos.x === 'number' && tileFree(G.mapId, pos.x, pos.y)) {
    G.player.x = pos.x;
    G.player.y = pos.y;
    G.player.dir = pos.dir || 'down';
  } else {
    const s = safeSpawn(G.mapId);
    G.player.x = s.x; G.player.y = s.y; G.player.dir = s.dir;
  }
  G.loaded = !!(meta && meta.started) && G.party.length > 0;

  /* 저장된 인스턴스 보정 */
  G.party.concat(G.storage).forEach(c => {
    c.lv = clamp(c.lv || 1, 1, 99);
    c.exp = c.exp || 0;
    const mx = maxHpOf(CARS_BY_ID[c.id], c.lv);
    if (typeof c.hp !== 'number' || c.hp > mx) c.hp = mx;
    if (c.hp < 0) c.hp = 0;
    c.hpMax = mx;
  });
}

/* ---------------- 자동차 인스턴스 ---------------- */
function statOf(base, lv) { return Math.floor(base * 2 * lv / 100) + 5; }
function maxHpOf(model, lv) { return Math.floor(model.stats.hp * 2 * lv / 100) + lv + 10; }

function newCar(id, lv) {
  const m = CARS_BY_ID[id];
  lv = clamp(lv || 1, 1, 99);
  const mx = maxHpOf(m, lv);
  return { id, lv, exp: 0, hp: mx, hpMax: mx };
}
function statsOf(car) {
  const m = CARS_BY_ID[car.id];
  return {
    max: maxHpOf(m, car.lv),
    atk: statOf(m.stats.atk, car.lv),
    def: statOf(m.stats.def, car.lv),
    spd: statOf(m.stats.spd, car.lv),
  };
}
function modelOf(car) { return CARS_BY_ID[car.id]; }
function expNeed(lv) { return lv * lv * 2; }
function expYield(model) {
  const s = model.stats;
  return Math.floor((s.hp + s.atk + s.def + s.spd) / 12);
}

function healParty() {
  G.party.forEach(c => { c.hp = maxHpOf(modelOf(c), c.lv); c.hpMax = maxHpOf(modelOf(c), c.lv); });
}
function partyAlive() { return G.party.some(c => c.hp > 0); }

function dexSee(id) {
  if (!G.dex.seen[id]) { G.dex.seen[id] = true; savePart('dex'); }
}
function dexCatch(id) {
  G.dex.seen[id] = true;
  G.dex.caught[id] = true;
  savePart('dex');
}
function dexCount() { return Object.keys(G.dex.caught).length; }

/* ---------------- 사운드 ---------------- */
const Snd = {
  ctx: null,
  master: null,
  noise: null,
  ready: false,

  init() {
    if (this.ready) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.24;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 0.4);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      this.ready = true;
      return true;
    } catch (e) { return false; }
  },

  resume() {
    if (!this.ready) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(freq, dur, type, vol, when, slideTo) {
    if (!this.ready || !G.meta.sound) return;
    const t0 = when == null ? this.ctx.currentTime : when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol == null ? 0.5 : vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  },

  hit(dur, vol, when, hp) {
    if (!this.ready || !G.meta.sound || !this.noise) return;
    const t0 = when == null ? this.ctx.currentTime : when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = hp ? 'highpass' : 'lowpass';
    f.frequency.setValueAtTime(hp ? 900 : 2600, t0);
    f.frequency.exponentialRampToValueAtTime(hp ? 2600 : 260, t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol == null ? 0.5 : vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t0); src.stop(t0 + dur);
  },

  seq(notes, step, type, vol) {
    if (!this.ready || !G.meta.sound) return;
    const t0 = this.ctx.currentTime + 0.01;
    notes.forEach((n, i) => {
      if (!n) return;
      this.tone(n, step * 0.95, type || 'square', vol == null ? 0.4 : vol, t0 + i * step);
    });
  },

  /* 기술 타입별 타격음 (화면 이펙트와 동기) */
  impact(type, heavy) {
    if (!this.ready || !G.meta.sound) return;
    const t = this.ctx.currentTime + 0.004;
    if (type === 'sport') {
      this.hit(0.16, 0.55, t);
      this.tone(520, 0.1, 'square', 0.26, t, 120);
      this.tone(1400, 0.05, 'square', 0.2, t + 0.03, 700);
    } else if (type === 'muscle') {
      this.hit(0.3, 0.62, t);
      this.tone(90, 0.22, 'sawtooth', 0.34, t, 46);
    } else if (type === 'offroad') {
      this.hit(0.22, 0.5, t, true);
      this.tone(220, 0.14, 'triangle', 0.22, t, 60);
    } else if (type === 'classic') {
      this.hit(0.13, 0.45, t);
      this.tone(880, 0.09, 'square', 0.24, t, 320);
      this.tone(1320, 0.06, 'triangle', 0.18, t + 0.04);
    } else {
      this.hit(0.12, 0.42, t, true);
      this.tone(1760, 0.08, 'square', 0.24, t, 540);
      this.tone(220, 0.12, 'sawtooth', 0.2, t + 0.02, 80);
    }
    if (heavy) { this.tone(64, 0.34, 'sine', 0.42, t); }
  },

  play(name) {
    if (!this.ready || !G.meta.sound) return;
    const t = this.ctx.currentTime + 0.005;
    switch (name) {
      case 'cursor': this.tone(760, 0.045, 'square', 0.22, t); break;
      case 'select': this.tone(660, 0.05, 'square', 0.3, t); this.tone(990, 0.07, 'square', 0.28, t + 0.05); break;
      case 'cancel': this.tone(330, 0.07, 'square', 0.25, t, 200); break;
      case 'bump': this.tone(140, 0.06, 'square', 0.22, t); break;
      case 'step': this.hit(0.035, 0.1, t); break;
      case 'encounter':
        this.seq([523, 659, 784, 1046, 784, 1046], 0.065, 'square', 0.36);
        break;
      case 'swing': this.tone(300, 0.12, 'sawtooth', 0.22, t, 900); break;
      case 'hit':
        this.hit(0.12, 0.5, t); this.tone(180, 0.09, 'square', 0.3, t, 70);
        break;
      case 'crit':
        this.hit(0.26, 0.66, t);
        this.tone(1400, 0.1, 'square', 0.3, t, 400);
        this.tone(70, 0.3, 'sine', 0.4, t);
        break;
      case 'weakhit': this.hit(0.06, 0.22, t); break;
      case 'throw': this.tone(980, 0.16, 'square', 0.26, t, 320); break;
      case 'shake':
        this.tone(520, 0.04, 'square', 0.24, t);
        this.tone(430, 0.04, 'square', 0.2, t + 0.06);
        break;
      case 'catch':
        this.seq([523, 659, 784, 1046, 1318, 1568], 0.085, 'square', 0.4);
        this.seq([262, 330, 392, 523], 0.13, 'triangle', 0.25);
        break;
      case 'escape':
        this.tone(600, 0.1, 'square', 0.26, t, 220);
        this.tone(220, 0.16, 'square', 0.2, t + 0.1, 120);
        break;
      case 'heal': this.seq([523, 659, 784, 1046], 0.1, 'triangle', 0.36); break;
      case 'levelup': this.seq([659, 784, 988, 1318, 1568], 0.075, 'square', 0.4); break;
      case 'faint': this.tone(440, 0.42, 'square', 0.3, t, 80); break;
      case 'save': this.seq([1046, 1318], 0.07, 'square', 0.32); break;
      case 'money':
        this.tone(1318, 0.06, 'square', 0.28, t);
        this.tone(1568, 0.1, 'square', 0.26, t + 0.06);
        break;
      case 'victory': this.seq([784, 784, 784, 1046, 1318, 1568], 0.11, 'square', 0.4); break;
      case 'warp': this.seq([392, 523, 659, 784], 0.055, 'triangle', 0.3); break;
      case 'badge':
        this.seq([659, 784, 1046, 1318, 1046, 1318, 1568], 0.11, 'square', 0.38);
        this.seq([330, 392, 523, 659], 0.2, 'triangle', 0.22);
        break;
      case 'chapter':
        this.seq([523, 0, 659, 784, 0, 1046], 0.14, 'triangle', 0.32);
        break;
      case 'gearbox':
        this.hit(0.08, 0.34, t);
        this.tone(180, 0.16, 'sawtooth', 0.24, t + 0.05, 420);
        break;
    }
  },
};

/* ---- 8비트 BGM ---- */
const NOTE = (() => {
  const names = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  return n => {
    const m = /^([A-G]#?)(-?\d)$/.exec(n);
    if (!m) return 0;
    return 440 * Math.pow(2, (names[m[1]] + (parseInt(m[2], 10) + 1) * 12 - 69) / 12);
  };
})();

const BGM = {
  cur: null, timer: null, next: 0, pos: 0, stepDur: 0.2,
  tracks: {
    field: {
      tempo: 132,
      lead: ['E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'C5', 'D5',
             'E5', 'G5', 'A5', 'B5', 'A5', 'G5', 'E5', 0,
             'F5', 'A5', 'C6', 'A5', 'G5', 'E5', 'D5', 'E5',
             'C5', 'D5', 'E5', 'G5', 'E5', 'D5', 'C5', 0],
      bass: ['C3', 0, 'G3', 0, 'A2', 0, 'E3', 0,
             'F2', 0, 'C3', 0, 'G2', 0, 'D3', 0,
             'F2', 0, 'C3', 0, 'A2', 0, 'E3', 0,
             'F2', 0, 'G2', 0, 'C3', 0, 'G3', 0],
    },
    battle: {
      tempo: 158,
      lead: ['A4', 'C5', 'E5', 'A5', 'G5', 'E5', 'C5', 'E5',
             'A4', 'C5', 'E5', 'A5', 'B5', 'A5', 'G5', 'E5',
             'F4', 'A4', 'C5', 'F5', 'E5', 'C5', 'A4', 'C5',
             'G4', 'B4', 'D5', 'G5', 'F5', 'D5', 'B4', 'D5'],
      bass: ['A2', 'A2', 'E3', 'E3', 'A2', 'A2', 'E3', 'E3',
             'F2', 'F2', 'C3', 'C3', 'G2', 'G2', 'D3', 'D3',
             'F2', 'F2', 'C3', 'C3', 'A2', 'A2', 'E3', 'E3',
             'G2', 'G2', 'D3', 'D3', 'A2', 'A2', 'E3', 'E3'],
    },
    tension: {
      tempo: 104,
      lead: ['D4', 0, 'D4', 'F4', 'E4', 0, 'A4', 0,
             'D4', 0, 'D4', 'G4', 'F4', 0, 'C5', 0],
      bass: ['D2', 'D2', 'A2', 'A2', 'Bb2', 'Bb2', 'A2', 'A2',
             'D2', 'D2', 'A2', 'A2', 'G2', 'G2', 'A2', 'A2'],
    },
  },
  start(name) {
    if (!Snd.ready || !G.meta.sound) return;
    if (this.cur === name) return;
    this.stop();
    const tr = this.tracks[name];
    if (!tr) return;
    this.cur = name;
    this.pos = 0;
    this.stepDur = 60 / tr.tempo / 2;
    this.next = Snd.ctx.currentTime + 0.05;
    this.timer = setInterval(() => this.tick(), 90);
  },
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null; this.cur = null;
  },
  tick() {
    if (!Snd.ready || !G.meta.sound) return;
    const tr = this.tracks[this.cur];
    if (!tr) return;
    const now = Snd.ctx.currentTime;
    if (this.next < now) this.next = now + 0.05;
    while (this.next < now + 0.3) {
      const i = this.pos;
      const ln = tr.lead[i % tr.lead.length];
      const bn = tr.bass[i % tr.bass.length];
      if (ln) Snd.tone(NOTE(ln), this.stepDur * 0.9, 'square', 0.085, this.next);
      if (bn) Snd.tone(NOTE(bn), this.stepDur * 1.6, 'triangle', 0.12, this.next);
      this.pos++;
      this.next += this.stepDur;
    }
  },
};

/* ---------------- 캔버스 ---------------- */
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const DPR = 2;
cv.width = SCREEN_W * DPR;
cv.height = SCREEN_H * DPR;
ctx.scale(DPR, DPR);
ctx.imageSmoothingEnabled = false;
ctx.textBaseline = 'top';

/* ---------------- 텍스트 ---------------- */
function setFont(px, bold) {
  ctx.font = (bold ? 'bold ' : '') + px + 'px Galmuri11, Galmuri9, "Noto Sans KR", sans-serif';
}
function txt(s, x, y, col, align, size) {
  setFont(size || 11);
  ctx.textAlign = align || 'left';
  ctx.fillStyle = col || '#20202a';
  ctx.fillText(s, Math.round(x), Math.round(y));
  ctx.textAlign = 'left';
}
function txtShadow(s, x, y, col, align, size) {
  setFont(size || 11);
  ctx.textAlign = align || 'left';
  ctx.fillStyle = 'rgba(10,8,16,0.55)';
  ctx.fillText(s, Math.round(x) + 1, Math.round(y) + 1);
  ctx.fillStyle = col || '#fff';
  ctx.fillText(s, Math.round(x), Math.round(y));
  ctx.textAlign = 'left';
}
function fitTxt(s, cx, y, maxW, col, size, align) {
  let sz = size || 10;
  while (sz > 6 && measure(s, sz) > maxW) sz--;
  txt(s, cx, y, col, align || 'center', sz);
}

function josa(word, pair) {
  const s = String(word).trim();
  const ch = s[s.length - 1] || '';
  const code = ch.charCodeAt(0);
  let hasJong = true;
  if (code >= 0xAC00 && code <= 0xD7A3) hasJong = ((code - 0xAC00) % 28) !== 0;
  else if (/[a-zA-Z]/.test(ch)) hasJong = !/[aeiouyAEIOUY]/.test(ch);
  else if (/[0-9]/.test(ch)) hasJong = true;
  return hasJong ? pair[0] : pair[1];
}
const eun = w => w + josa(w, ['은', '는']);
const iGa = w => w + josa(w, ['이', '가']);
const eul = w => w + josa(w, ['을', '를']);
function measure(s, size) {
  setFont(size || 11);
  return ctx.measureText(s).width;
}
function wrapLines(s, maxW, size) {
  setFont(size || 11);
  const out = [];
  String(s).split('\n').forEach(para => {
    let line = '';
    para.split(' ').forEach(word => {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width <= maxW) { line = test; return; }
      if (line) { out.push(line); line = ''; }
      let cur = '';
      for (const ch of word) {
        if (ctx.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; }
        else cur += ch;
      }
      line = cur;
    });
    out.push(line);
  });
  return out;
}

/* ---------------- 패널·프레임 ---------------- */
const C = {
  ink: '#23212c',
  inkSoft: '#57506280',
  cream: '#f8f4e6',
  cream2: '#e9e2cc',
  line: '#3b3746',
  dark: '#14131a',
  gold: '#c99a2e',
  green: '#3f7a3a',
  red: '#bf3a30',
  blue: '#2f6fd0',
  soft: '#8d86a0',
};

function shadowRect(x, y, w, h, col) {
  ctx.fillStyle = col || 'rgba(12,10,20,0.25)';
  ctx.fillRect(x + 2, y + 2, w, h);
}

function panel(x, y, w, h, opts) {
  opts = opts || {};
  const fill = opts.fill || C.cream;
  const line = opts.line || C.line;
  if (opts.shadow !== false) shadowRect(x + 1, y + 1, w, h, 'rgba(10,8,16,0.28)');
  ctx.fillStyle = line;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = shade(fill, 0.55);
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
}

/* ---------------- 픽셀 스프라이트: 자동차 ---------------- */
const spriteCache = new Map();

function mkSprite(model, px, flip, tint) {
  const key = model.id + '|' + px + '|' + (flip ? 1 : 0) + '|' + (tint || '');
  let hit = spriteCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = SPR_W * px; c.height = SPR_H * px;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  drawCarPixels(g, model, px, flip);
  if (tint) {
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = 0.74;
    g.fillStyle = tint;
    g.fillRect(0, 0, c.width, c.height);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  spriteCache.set(key, c);
  return c;
}

function drawCar(ctx2, model, x, y, px, flip, tint) {
  const c = mkSprite(model, px, flip, tint);
  ctx2.drawImage(c, Math.round(x), Math.round(y), SPR_W * px, SPR_H * px);
}

/* 지정한 박스에 맞춰 그리기 (카드·전당등록용) */
function drawCarFit(ctx2, model, x, y, w, h, flip, tint) {
  const c = mkSprite(model, 2, flip, tint);
  ctx2.drawImage(c, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

const SHAPE_PROFILES = {
  sedan: { rows: [[5,12,20],[6,11,21],[7,10,22],[8,9,23],[9,8,25],[10,4,29],[11,3,30],[12,3,30],[13,3,30],[14,3,30],[15,4,29]],
           cab: [10,22], glass: [6,9] },
  hatch: { rows: [[4,8,21],[5,7,22],[6,7,23],[7,8,24],[8,9,25],[9,8,26],[10,4,29],[11,3,30],[12,3,30],[13,3,30],[14,3,30],[15,4,29]],
           cab: [7,24], glass: [5,9] },
  wedge: { rows: [[8,11,19],[9,10,21],[10,8,24],[11,5,27],[12,3,30],[13,3,31],[14,3,30],[15,4,29]],
           cab: [9,24], glass: [9,11] },
  classic: { rows: [[3,12,19],[4,11,20],[5,11,21],[6,11,21],[7,11,21],[8,11,22],[9,9,25],[10,5,28],[11,4,29],[12,4,29],[13,4,29],[14,4,29],[15,5,28]],
           cab: [10,21], glass: [4,8] },
  muscle: { rows: [[5,12,19],[6,11,20],[7,10,21],[8,9,23],[9,8,26],[10,4,29],[11,3,30],[12,3,30],[13,3,30],[14,3,30],[15,4,29]],
           cab: [9,22], glass: [6,9] },
  box: { rows: [[3,8,23],[4,7,24],[5,7,24],[6,7,24],[7,7,24],[8,7,25],[9,5,27],[10,3,29],[11,3,29],[12,3,29],[13,3,29],[14,3,29],[15,4,28]],
           cab: [7,24], glass: [4,8] },
  truck: { rows: [[4,9,20],[5,8,20],[6,8,20],[7,8,20],[8,8,21],[9,8,26],[10,5,28],[11,4,29],[12,4,29],[13,4,29],[14,4,29],[15,5,28]],
           cab: [9,20], glass: [5,8] },
  roadster: { rows: [[9,10,19],[10,6,27],[11,4,29],[12,3,30],[13,3,30],[14,3,30],[15,4,29]],
           cab: [9,20], glass: [10,10] },
  rally: { rows: [[4,8,21],[5,7,22],[6,7,23],[7,8,24],[8,9,25],[9,8,26],[10,3,30],[11,2,31],[12,2,31],[13,2,31],[14,3,30],[15,4,29]],
           cab: [7,24], glass: [5,9] },
  antique: { rows: [[2,12,18],[3,11,19],[4,11,19],[5,11,20],[6,11,20],[7,11,21],[8,11,22],[9,9,24],[10,6,27],[11,4,28],[12,4,28],[13,4,28],[14,4,28],[15,5,27]],
           cab: [10,22], glass: [3,7] },
  /* ---- 전설의 카 전용 실루엣 ---- */
  f40: { rows: [[6,12,19],[7,10,21],[8,9,23],[9,7,25],[10,5,28],[11,3,30],[12,3,31],[13,3,31],[14,3,31],[15,4,30]],
           cab: [10,22], glass: [7,9] },
  mcl: { rows: [[7,11,20],[8,10,22],[9,9,24],[10,7,27],[11,5,29],[12,3,31],[13,3,31],[14,3,31],[15,4,30]],
           cab: [10,21], glass: [7,9] },
  chi: { rows: [[6,11,20],[7,9,22],[8,7,24],[9,5,27],[10,4,29],[11,3,31],[12,3,31],[13,3,31],[14,3,31],[15,4,30]],
           cab: [10,22], glass: [7,9] },
};

function drawCarPixels(g, model, px, flip) {
  const sp = model.sp;
  const body = sp.b;
  const acc = sp.a || '#e8e2d8';
  const glass = sp.g || '#2b3540';
  const glassHi = shade(glass, 0.5);
  const dark = shade(body, -0.34);
  const darker = shade(body, -0.56);
  const lite = shade(body, 0.34);
  const trim = '#c2c6ce';
  const lamp = '#ffe89a';
  const tail = '#d8433a';
  const tire = '#191920';

  const P = (x, y, w, h, col) => {
    if (w <= 0 || h <= 0) return;
    const X = flip ? (SPR_W - x - w) : x;
    g.fillStyle = col;
    g.fillRect(Math.round(X * px), Math.round(y * px), Math.round(w * px), Math.round(h * px));
  };
  const wheel = (cx, cy, r) => {
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) + 0.15);
      P(cx - half, cy + dy, half * 2 + 1, 1, tire);
    }
    P(cx, cy, 1, 1, '#c6ccd4');
  };

  const prof = SHAPE_PROFILES[sp.sh] || SHAPE_PROFILES.sedan;
  const rows = prof.rows;
  const WO = 16, WR = 2;
  const RWX = sp.small ? 9 : 8;
  const FWX = sp.small ? 24 : 25;

  rows.forEach(r => P(r[1], r[0], r[2] - r[1] + 1, 1, body));
  const bottomY = rows[rows.length - 1][0];
  rows.filter(r => r[0] >= bottomY - 2).forEach(r => P(r[1], r[0], r[2] - r[1] + 1, 1, dark));

  const gY = prof.glass;
  for (let y = gY[0]; y <= gY[1]; y++) {
    const r = rows.find(q => q[0] === y);
    if (!r) continue;
    const x0 = Math.max(r[1] + 1, prof.cab[0]);
    const x1 = Math.min(r[2] - 1, prof.cab[1]);
    if (x1 > x0) P(x0, y, x1 - x0 + 1, 1, glass);
  }
  if (gY[1] >= gY[0]) {
    const mid = Math.round((prof.cab[0] + prof.cab[1]) / 2);
    P(mid, gY[0], 1, gY[1] - gY[0] + 1, body);
    const r0 = rows.find(q => q[0] === gY[0]);
    if (r0) P(Math.max(r0[1] + 2, prof.cab[0] + 1), gY[0], 2, 1, glassHi);
  }

  [RWX, FWX].forEach(cx => {
    rows.filter(r => r[0] >= WO - 3).forEach(r => {
      const x0 = Math.max(r[1], cx - 3), x1 = Math.min(r[2], cx + 3);
      if (x1 >= x0) P(x0, r[0], x1 - x0 + 1, 1, darker);
    });
  });

  const wide = rows.find(r => r[0] === 11) || rows[rows.length - 2];
  const bx0 = wide[1], bx1 = wide[2];
  P(bx0, 13, 2, 2, trim);
  P(bx1 - 1, 13, 2, 2, trim);
  P(bx1 - 1, 10, 1, 2, lamp);
  P(bx0, 10, 1, 2, tail);

  if (sp.sh === 'rally') {
    P(RWX - 4, WO - 4, 9, 2, darker);
    P(FWX - 4, WO - 4, 9, 2, darker);
    const ry = rows[0][0], rx = rows[0][1];
    P(rx + 1, ry - 1, 9, 1, '#2a2d31');
    P(rx + 2, ry - 2, 2, 1, lamp);
    P(rx + 6, ry - 2, 2, 1, lamp);
  }
  if (sp.sh === 'antique') {
    const w = rows.find(r => r[0] === 11);
    P(w[2] - 2, 8, 3, 5, '#b08a2c');
    P(w[2] - 2, 9, 2, 2, '#e6d19a');
    [[RWX, WO], [FWX, WO]].forEach(([cx, cy]) => {
      P(cx - 1, cy, 3, 1, '#c8a860');
      P(cx, cy - 1, 1, 3, '#c8a860');
    });
  }
  if (sp.stripe) P(bx0 + 1, 12, bx1 - bx0 - 2, 1, acc);
  if (sp.half) P(bx0, 11, bx1 - bx0 + 1, 2, '#242429');

  wheel(RWX, WO, WR);
  wheel(FWX, WO, WR);

  const deckY = { sedan: 10, hatch: 10, muscle: 10, rally: 10, classic: 10, box: 9, wedge: 11, roadster: 11, truck: 10, antique: 10, f40: 10, mcl: 11, chi: 10 }[sp.sh] || 10;
  if (sp.wing) {
    const wy = deckY - 2 - sp.wing;
    P(bx0 - 1, wy, 8, 1, acc);
    P(bx0 - 1, wy + 1, 8, 1, shade(acc, -0.4));
    P(bx0, wy + 2, 2, deckY - wy - 2, dark);
    P(bx0 + 5, wy + 2, 2, deckY - wy - 2, dark);
  }
  if (sp.rack) P(7, rows[0][0] - 1, 18, 1, '#2a2d31');
  if (sp.spare) {
    P(bx0 - 2, 10, 3, 4, darker);
    P(bx0 - 1, 11, 1, 2, '#aab1ba');
  }
  if (sp.lamp === 'popup') { P(bx1 - 5, 9, 4, 1, trim); P(bx1 - 4, 10, 2, 1, lamp); }
  if (sp.gull) P(bx0, 10, 2, 1, '#e8e8e8');

  /* ---------------- 전설의 카 고유 장식 ---------------- */
  if (sp.lg === 'f40') {
    /* 사이드 에어 덕트 + 앞 스플리터 + 2단 리어윙 */
    P(bx0 + 2, 11, 4, 2, '#15171b');
    P(bx0 + 2, 11, 4, 1, '#3c424b');
    P(bx0 + 6, 12, 1, 1, '#15171b');
    P(bx1 - 4, 15, 5, 1, '#15171b');
    P(bx1 - 5, 14, 1, 1, '#2a2d31');
    P(bx0 + 1, deckY - 4, 1, 4, dark);
    P(bx0 + 5, deckY - 4, 1, 4, dark);
    P(bx0, deckY - 6, 9, 1, acc);
    P(bx0, deckY - 5, 9, 1, shade(acc, -0.35));
    /* 앞 범퍼 그릴 */
    P(bx1 - 6, 13, 4, 1, darker);
  }
  if (sp.lg === 'mcl') {
    /* 은색 하부 + 중앙 운전석 루프 스쿱 + 엔진룸 그릴 */
    rows.filter(r => r[0] >= 14).forEach(r => P(r[1] + 1, r[0], r[2] - r[1] - 1, 1, acc));
    P(bx0 + 3, 13, bx1 - bx0 - 6, 1, shade(acc, -0.22));
    const mid = Math.round((bx0 + bx1) / 2);
    P(mid - 1, 7, 2, 4, '#2a2d31');
    P(mid - 1, 7, 1, 3, '#4a4f57');
    P(bx0 + 2, 10, 3, 1, '#e9c45c');
    P(bx0 + 1, 9, 1, 1, '#e9c45c');
  }
  if (sp.lg === 'chi') {
    /* C라인 + 투톤 하부 */
    rows.filter(r => r[0] >= 14).forEach(r => P(r[1] + 1, r[0], r[2] - r[1] - 1, 1, acc));
    P(bx1 - 7, 9, 1, 1, '#e8eef6');
    P(bx1 - 8, 10, 1, 2, '#e8eef6');
    P(bx1 - 8, 12, 1, 1, '#9fb4cc');
    P(bx1 - 7, 13, 1, 1, '#e8eef6');
    P(bx1 - 6, 13, 4, 1, '#9fb4cc');
    P(bx0 + 1, 13, 4, 1, '#9fb4cc');
  }
}

/* ---------------- 픽셀 스프라이트: 인물 (24x30 · F1 레이싱 슈트) ---------------- */
const PW = 24, PH = 30;
const INK = '#12121c';

/* 역할별 레이싱 슈트 팔레트 */
const RACER = {
  /* 주인공 — 슈마허 시그니처 페라리 레드 + 화이트/골드 */
  player: {
    suit: '#d21f2e', suitD: '#8e1119', suitL: '#f0525a',
    trim: '#f8f2e4', trimD: '#cfc5ae', trimL: '#ffffff',
    gold: '#e9c45c', goldD: '#a9822a',
    head: 'helmet', helm: '#d21f2e', helmD: '#8e1119', helmL: '#f4686e',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#2b2119', hairD: '#170f08',
    skin: '#f4c69c', skinD: '#cd9367', skinL: '#ffe0ba',
    mouth: '#a8523c', eye: '#1c1a24',
    boot: '#1c1e27', bootD: '#0b0c10', bootL: '#3c4050', glove: '#23262f',
    belt: '#191a21', buckle: '#e9c45c',
  },
  /* 라이벌 준 — 로얄 블루 + 화이트, 뾰족한 헤어 */
  rival: {
    suit: '#3053c2', suitD: '#1c3278', suitL: '#587ce8',
    trim: '#f2f4fa', trimD: '#c6cbdb', trimL: '#ffffff',
    gold: '#dfe6f4', goldD: '#9aa6bd',
    head: 'hair', helm: '#35231a', helmD: '#20130b', helmL: '#513528',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#3a2619', hairD: '#1d1109',
    skin: '#f2c096', skinD: '#cb9066', skinL: '#ffdcb4',
    mouth: '#a2503a', eye: '#1c1a24',
    boot: '#1c1e27', bootD: '#0b0c10', bootL: '#3c4050', glove: '#23262f',
    belt: '#191a21', buckle: '#e9c45c',
  },
  /* 차박사 — 화이트/실버 피트 크루 치프 + 헤드셋·고글 */
  doc: {
    suit: '#eef1f6', suitD: '#b4bccb', suitL: '#ffffff',
    trim: '#2f6fb8', trimD: '#1d4d86', trimL: '#7fb4e8',
    gold: '#d8dde8', goldD: '#9aa2b2',
    head: 'goggle', helm: '#cfd3dc', helmD: '#98a0ad', helmL: '#f2f5fa',
    visor: '#28405f', visorD: '#16233a', visorL: '#9fd0f2',
    hair: '#d9dbe2', hairD: '#a4a8b2',
    skin: '#f2c096', skinD: '#cb9165', skinL: '#ffdcb4',
    mouth: '#a8513c', eye: '#1c1a24',
    boot: '#3a4050', bootD: '#22262e', bootL: '#5a6270', glove: '#2b303c',
    belt: '#2b303c', buckle: '#c8ceda',
  },
  /* 블랙피스톤단 — 올블랙 + 네온 레드 */
  gang: {
    suit: '#282932', suitD: '#141519', suitL: '#40424e',
    trim: '#e0243a', trimD: '#8e0f1f', trimL: '#ff6072',
    gold: '#e0243a', goldD: '#8e0f1f',
    head: 'full', helm: '#1d1e26', helmD: '#0c0d12', helmL: '#353742',
    visor: '#d81f30', visorD: '#7a0f1c', visorL: '#ff7a86',
    hair: '#1a1618', hairD: '#0d0b0c',
    skin: '#e8bc94', skinD: '#bd9068', skinL: '#ffd4a8',
    mouth: '#8a4038', eye: '#14141a',
    boot: '#111116', bootD: '#07070a', bootL: '#2c2d38', glove: '#1a1b22',
    belt: '#111116', buckle: '#e0243a',
  },
  /* 국도 관장 광수 — 에메랄드 + 골드 */
  gym1: {
    suit: '#17936b', suitD: '#0d684a', suitL: '#32c796',
    trim: '#e9c45c', trimD: '#a9822a', trimL: '#fff0b8',
    gold: '#e9c45c', goldD: '#a9822a',
    head: 'helmet', helm: '#17936b', helmD: '#0d684a', helmL: '#3cd39e',
    visor: '#1d3a48', visorD: '#11232c', visorL: '#9fe0e8',
    hair: '#241c14', hairD: '#140e08',
    skin: '#e9b88c', skinD: '#c08a5e', skinL: '#fbcf9e',
    mouth: '#a04c38', eye: '#1c1a24',
    boot: '#20242c', bootD: '#0f1116', bootL: '#3e4450', glove: '#232a30',
    belt: '#1b2028', buckle: '#e9c45c',
  },
  /* 서킷 관장 태훈 — 퍼플 */
  gym2: {
    suit: '#7c40cc', suitD: '#522690', suitL: '#a76cee',
    trim: '#f0e8ff', trimD: '#c3b2e0', trimL: '#ffffff',
    gold: '#e9c45c', goldD: '#a9822a',
    head: 'cap', helm: '#7c40cc', helmD: '#522690', helmL: '#a76cee',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#2a2118', hairD: '#170f08',
    skin: '#f2c096', skinD: '#cb9165', skinL: '#ffdcb4',
    mouth: '#a8513c', eye: '#1c1a24',
    boot: '#20242c', bootD: '#0f1116', bootL: '#3e4450', glove: '#232a30',
    belt: '#1b1d24', buckle: '#e9c45c',
  },
  /* 험로 관장 민수 — 오렌지 */
  gym3: {
    suit: '#e8781f', suitD: '#b05310', suitL: '#ffa24c',
    trim: '#2c2e37', trimD: '#15161b', trimL: '#5a5e6a',
    gold: '#ffd45e', goldD: '#c29a26',
    head: 'cap', helm: '#e8781f', helmD: '#b05310', helmL: '#ffa24c',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#3a2a1a', hairD: '#211608',
    skin: '#dcac80', skinD: '#b8825a', skinL: '#f7cba0',
    mouth: '#9a4a36', eye: '#1c1a24',
    boot: '#2a2a30', bootD: '#14141a', bootL: '#4a4a54', glove: '#2a2a30',
    belt: '#1b1d24', buckle: '#ffd45e',
  },
  /* 챔피언 차신 — 골드/화이트 */
  champ: {
    suit: '#e9c45c', suitD: '#a9822a', suitL: '#fff2b8',
    trim: '#fbfaf4', trimD: '#cdc8b4', trimL: '#ffffff',
    gold: '#8a6a1a', goldD: '#5e4710',
    head: 'helmet', helm: '#26262f', helmD: '#13131a', helmL: '#454652',
    visor: '#e9c45c', visorD: '#8a6a1a', visorL: '#fff2b8',
    hair: '#20202a', hairD: '#101018',
    skin: '#e9b88c', skinD: '#c08a5e', skinL: '#fbcf9e',
    mouth: '#a04c38', eye: '#1c1a24',
    boot: '#1a1a22', bootD: '#0b0b10', bootL: '#38394a', glove: '#23242c',
    belt: '#1a1a22', buckle: '#fbfaf4',
  },
  /* 마을 주민 — 피트 크루 점프슈트(네이비) */
  villager: {
    suit: '#33477e', suitD: '#1d2b52', suitL: '#546ead',
    trim: '#e8e2cc', trimD: '#bdb69c', trimL: '#ffffff',
    gold: '#e8b04a', goldD: '#a87c22',
    head: 'cap', helm: '#33477e', helmD: '#1d2b52', helmL: '#546ead',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#2e2620', hairD: '#191310',
    skin: '#eec096', skinD: '#c78f64', skinL: '#fbcf9e',
    mouth: '#a2503a', eye: '#1c1a24',
    boot: '#2a2622', bootD: '#151210', bootL: '#4a443c', glove: '#2a2a2e',
    belt: '#1b1d24', buckle: '#c8c2aa',
  },
  /* 마을 주민2 — 피트 크루 점프슈트(틸) */
  villager2: {
    suit: '#2b7a72', suitD: '#175049', suitL: '#4fb0a4',
    trim: '#f0e8d0', trimD: '#c4bda2', trimL: '#ffffff',
    gold: '#e8b04a', goldD: '#a87c22',
    head: 'cap', helm: '#2b7a72', helmD: '#175049', helmL: '#4fb0a4',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#241e1a', hairD: '#131010',
    skin: '#f2c69e', skinD: '#cb9569', skinL: '#ffe0ba',
    mouth: '#a2503a', eye: '#1c1a24',
    boot: '#24262c', bootD: '#121318', bootL: '#42444e', glove: '#2a2a2e',
    belt: '#1b1d24', buckle: '#c8c2aa',
  },
};
RACER.racer = RACER.gym1;
RACER.ranger = RACER.gym3;

function rect(g, x, y, w, h, c) {
  if (!c || w <= 0 || h <= 0) return;
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

/* 실루엣 외곽 1px 아웃라인 (마스크 방식) */
function outlineSprite(c) {
  const g = c.getContext('2d');
  const w = c.width, h = c.height;
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] > 8 ? 1 : 0;
  const [ir, ig, ib] = hexToRgb(INK);
  const hits = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (solid[i]) continue;
      if ((y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w]) ||
          (x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1])) hits.push(i);
    }
  }
  for (const i of hits) {
    d[i * 4] = ir; d[i * 4 + 1] = ig; d[i * 4 + 2] = ib; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

/* =========================================================
   정면 · 후면
   ========================================================= */
function paintFront(g, K, f, back) {
  const R = (x, y, w, h, c) => rect(g, x, y, w, h, c);
  const B = (f === 1 || f === 3) ? -1 : 0;            /* 상체 흔들림 */
  const sw = f === 1 ? 1 : (f === 3 ? -1 : 0);        /* 팔 스윙 */

  /* ---------- 다리 ---------- */
  [[7, f === 1 ? 2 : 0, -1], [13, f === 3 ? 2 : 0, 1]].forEach(([x, lift, side]) => {
    const top = 22 + B;
    const h = 8 - B - lift;                   /* 발끝 y=29 */
    R(x, top, 4, h, K.suitD);                 /* 바지 */
    R(x, top, 3, h - 2, K.suit);
    R(x + 2, top, 1, h - 2, K.suitD);
    R(x, top, 3, 1, K.suitL);                 /* 허벅지 하이라이트 */
    R(x, top + 1, 1, h - 4, K.suitD);         /* 바깥 그늘 */
    R(x - 1, top + h - 2, 5, 2, K.boot);      /* 부츠 */
    R(x - 1, top + h - 2, 3, 1, K.bootL || K.boot);
    R(x - 1, top + h - 1, 5, 1, K.bootD);
    R(x, top + h - 3, 1, 1, K.gold);
  });

  /* ---------- 몸통 ---------- */
  const t = 13 + B;
  R(9, t, 6, 1, K.suitD);                     /* 목 */
  R(11, t, 2, 1, K.trimD);
  R(5, t + 1, 14, 2, K.suit);                 /* 어깨 */
  R(6, t + 1, 12, 1, K.suitL);
  R(5, t + 1, 1, 2, K.suitD);
  R(18, t + 1, 1, 2, K.suitD);
  R(6, t + 3, 12, 4, K.suit);                 /* 가슴 */
  R(6, t + 3, 1, 4, K.suitL);
  R(17, t + 3, 1, 4, K.suitD);
  R(11, t + 1, 1, 7, K.trimL);                /* 지퍼 */
  R(12, t + 1, 1, 7, K.trimD);
  R(11, t + 4, 2, 1, K.gold);
  R(7, t + 7, 10, 2, K.belt);                 /* 벨트 */
  R(7, t + 7, 10, 1, shade(K.belt, 0.2));
  R(11, t + 7, 2, 2, K.buckle);
  R(11, t + 7, 1, 1, K.trimL);
  R(7, t + 9, 10, 1, K.suitD);                /* 골반 */

  if (back) {
    R(7, t + 3, 10, 3, K.suitD);              /* 등판 패널 */
    R(8, t + 3, 8, 2, K.suit);
    R(9, t + 3, 2, 2, K.trimD);
    R(12, t + 3, 3, 1, K.trimD);
    R(13, t + 4, 1, 1, K.gold);
  } else {
    R(7, t + 3, 3, 2, K.trimD);               /* 가슴 스폰서 패치 */
    R(7, t + 3, 3, 1, K.trimL);
    R(8, t + 4, 1, 1, K.gold);
    R(14, t + 3, 3, 2, K.goldD);
    R(15, t + 3, 1, 1, K.gold);
    R(14, t + 5, 3, 1, K.suitD);
  }

  /* ---------- 팔 ---------- */
  const ay = t + 2;                            /* y15 */
  R(2, ay + sw, 4, 8, K.suit);
  R(2, ay + sw, 1, 8, K.suitL);
  R(5, ay + sw, 1, 8, K.suitD);
  R(2, ay + sw, 4, 1, K.suitL);
  R(2, ay + sw + 1, 4, 1, K.suitD);
  R(2, ay + sw + 6, 4, 2, K.glove);
  R(2, ay + sw + 6, 4, 1, K.suitD);
  R(18, ay - sw, 4, 8, K.suit);
  R(18, ay - sw, 1, 8, K.suitL);
  R(21, ay - sw, 1, 8, K.suitD);
  R(18, ay - sw, 4, 1, K.suitL);
  R(18, ay - sw + 1, 4, 1, K.suitD);
  R(18, ay - sw + 6, 4, 2, K.glove);
  R(18, ay - sw + 6, 4, 1, K.suitD);
  /* 팔-몸통 분리선 */
  R(5, ay + 2, 1, 5, INK);
  R(18, ay + 2, 1, 5, INK);
}

/* ---------- 정면 머리 ---------- */
function paintHeadFront(g, K, back) {
  const R = (x, y, w, h, c) => rect(g, x, y, w, h, c);

  if (K.head === 'hair') {
    /* 뾰족 헤어 */
    R(10, 0, 4, 1, K.hair);
    R(9, 1, 6, 1, K.hair);
    R(8, 2, 9, 2, K.hair);
    R(7, 4, 11, 2, K.hair);
    R(7, 4, 3, 3, K.hairD);
    R(15, 4, 3, 1, K.hairD);
    R(6, 2, 1, 2, K.hair);
    R(18, 2, 1, 3, K.hair);
    R(9, 1, 2, 1, K.hairD);
    R(14, 0, 1, 1, K.hairD);
    R(6, 6, 2, 4, K.hair);
    R(17, 6, 2, 4, K.hair);
    R(6, 9, 1, 2, K.hairD);
    R(17, 9, 1, 2, K.hairD);
    R(7, 5, 2, 1, K.hairD);
    R(15, 5, 2, 1, K.hairD);
    if (back) {
      R(7, 3, 11, 9, K.hair);
      R(8, 3, 9, 1, shade(K.hair, 0.18));
      R(9, 4, 7, 1, shade(K.hair, 0.12));
      R(7, 9, 11, 3, K.hairD);
      R(9, 12, 7, 1, K.skinD);        /* 목덜미 */
      R(11, 1, 2, 1, K.hair);
      R(8, 6, 9, 1, K.hairD);
      R(12, 7, 1, 2, K.hairD);
      return;
    }
    R(8, 6, 9, 7, K.skin);
    R(8, 6, 9, 1, K.skinL);
    R(8, 12, 9, 1, K.skinD);
    R(9, 8, 2, 2, K.eye);
    R(14, 8, 2, 2, K.eye);
    R(9, 8, 1, 1, K.eyeL || '#5a6a86');
    R(14, 8, 1, 1, K.eyeL || '#5a6a86');
    R(11, 9, 2, 1, K.skinD);
    R(10, 11, 3, 1, K.mouth);
    R(8, 10, 1, 2, K.skinD);
    R(16, 10, 1, 2, K.skinD);
    return;
  }

  if (K.head === 'full') {
    /* 풀페이스 다크 헬멧 */
    R(9, 0, 6, 1, K.helm);
    R(8, 1, 8, 2, K.helm);
    R(7, 3, 10, 2, K.helm);
    R(5, 5, 14, 1, K.helmD);
    R(6, 6, 12, 5, K.helm);
    R(7, 10, 10, 4, K.helm);
    R(8, 11, 8, 2, K.helmD);
    R(9, 1, 2, 2, K.helmL);
    R(6, 6, 1, 5, K.helmL);
    R(17, 6, 1, 5, K.helmD);
    R(7, 6, 10, 3, K.visor);
    R(8, 6, 5, 1, K.visorL);
    R(8, 8, 4, 1, K.visorD);
    R(11, 0, 2, 1, K.visorD);
    R(9, 12, 6, 1, K.trimD);
    return;
  }

  /* ---------- 헬멧 / 캡 / 고글 ---------- */
  /* 왕관 */
  R(9, 0, 6, 1, K.helm);
  R(8, 1, 8, 2, K.helm);
  R(7, 3, 10, 2, K.helm);
  R(9, 1, 2, 2, K.helmL);
  R(7, 3, 2, 1, K.helmL);
  R(15, 3, 2, 2, K.helmD);
  /* 센터 스트라이프 */
  R(11, 0, 1, 4, K.trim);
  R(12, 1, 1, 3, K.trimD);
  R(11, 3, 2, 1, K.gold);
  /* 바이저 (넓은 챙) */
  R(5, 4, 14, 2, K.visor);
  R(6, 4, 4, 1, K.visorL);
  R(16, 5, 3, 1, K.visorD);
  R(5, 5, 2, 1, K.visorD);
  /* 헬멧 옆면 */
  R(6, 6, 1, 7, K.helm);
  R(17, 6, 1, 7, K.helm);
  R(6, 6, 1, 1, K.helmD);
  R(17, 6, 1, 1, K.helmD);
  R(6, 12, 1, 1, K.helmD);
  R(17, 12, 1, 1, K.helmD);

  if (back) {
    R(7, 6, 10, 7, K.helmD);
    R(8, 6, 8, 6, K.helm);
    R(8, 12, 9, 1, K.helmD);
    R(11, 6, 2, 6, K.trim);
    R(11, 6, 1, 6, K.trimL);
    R(8, 8, 3, 1, K.helmD);
    R(13, 8, 3, 1, K.helmD);
    R(8, 10, 3, 1, K.helmD);
    R(13, 10, 3, 1, K.helmD);
    return;
  }

  /* ---------- 얼굴 ---------- */
  R(7, 6, 10, 7, K.skin);
  R(7, 6, 10, 1, K.skinL);
  R(7, 12, 10, 1, K.skinD);
  R(9, 8, 2, 2, K.eye);
  R(13, 8, 2, 2, K.eye);
  R(11, 9, 2, 1, K.skinD);
  R(11, 10, 2, 1, K.skinD);
  R(10, 11, 3, 1, K.mouth);
  R(7, 11, 1, 2, K.skinD);
  R(16, 11, 1, 2, K.skinD);

  if (K.head === 'goggle') {
    R(7, 7, 10, 3, K.helmD);
    R(8, 7, 8, 2, K.visor);
    R(8, 7, 3, 1, K.visorL);
    R(13, 8, 3, 1, K.visorD);
    R(6, 7, 1, 3, K.helm);
    R(17, 7, 1, 3, K.helm);
    R(8, 10, 2, 1, K.skinD);
    R(10, 11, 3, 1, K.mouth);
  }
  if (K.head === 'cap') {
    R(5, 5, 14, 1, K.helmD);
    R(6, 6, 12, 1, K.helm);
    R(11, 6, 2, 1, K.trimD);
  }
}

/* =========================================================
   측면 (오른쪽)
   ========================================================= */
function paintSide(g, K, f) {
  const R = (x, y, w, h, c) => rect(g, x, y, w, h, c);
  const B = (f === 1 || f === 3) ? -1 : 0;
  const sw = f === 1 ? 1 : (f === 3 ? -1 : 0);
  const stride = f === 1 ? 1 : (f === 3 ? -1 : 0);

  /* ---------- 다리 ---------- */
  const bTop = 22 + B, bLift = f === 3 ? 1 : 0;
  const bH = 8 - B - bLift;
  R(7 - stride, bTop, 4, bH, K.suitD);
  R(7 - stride, bTop, 3, bH - 2, K.suit);
  R(8 - stride, bTop, 1, bH - 3, K.suitL);
  R(6 - stride, bTop + bH - 2, 5, 2, K.boot);
  R(6 - stride, bTop + bH - 2, 3, 1, K.bootL || K.boot);
  R(6 - stride, bTop + bH - 1, 5, 1, K.bootD);

  const fTop = 22 + B, fLift = f === 1 ? 1 : 0;
  const fH = 8 - B - fLift;
  R(12 + stride, fTop, 4, fH, K.suitD);
  R(12 + stride, fTop, 3, fH - 2, K.suit);
  R(13 + stride, fTop, 1, fH - 3, K.suitL);
  R(12 + stride, fTop + fH - 2, 5, 2, K.boot);
  R(12 + stride, fTop + fH - 2, 3, 1, K.bootL || K.boot);
  R(12 + stride, fTop + fH - 1, 5, 1, K.bootD);
  R(14 + stride, fTop + fH - 2, 1, 1, K.gold);

  /* ---------- 몸통 ---------- */
  const t = 13 + B;
  R(9, t, 5, 1, K.suitD);                     /* 목 */
  R(10, t, 2, 1, K.trimD);
  R(7, t + 1, 10, 2, K.suit);                 /* 어깨 */
  R(8, t + 1, 8, 1, K.suitL);
  R(7, t + 1, 1, 2, K.suitD);
  R(8, t + 3, 9, 4, K.suit);                  /* 가슴 */
  R(8, t + 3, 1, 4, K.suitD);
  R(9, t + 3, 1, 4, K.suitL);
  R(16, t + 3, 1, 4, K.trimD);                /* 앞섶 라인 */
  R(8, t + 7, 9, 2, K.belt);                  /* 벨트 */
  R(8, t + 7, 9, 1, shade(K.belt, 0.2));
  R(15, t + 7, 2, 2, K.buckle);
  R(9, t + 2, 4, 2, K.suitD);                 /* 옆 스폰서 패치 */
  R(9, t + 2, 3, 1, K.trimD);
  R(11, t + 3, 2, 1, K.gold);

  /* ---------- 가까운 쪽 팔 ---------- */
  R(10 + sw, t + 2, 4, 8, K.suitD);
  R(10 + sw, t + 2, 3, 7, K.suit);
  R(10 + sw, t + 2, 1, 7, K.suitL);
  R(10 + sw, t + 2, 4, 1, K.suitL);
  R(10 + sw, t + 3, 4, 1, K.suitD);
  R(10 + sw, t + 6, 4, 1, K.suitD);
  R(10 + sw, t + 8, 4, 2, K.glove);
  R(10 + sw, t + 9, 4, 1, K.bootL || K.bootD);

  /* ---------- 머리 ---------- */
  const helm = K.helm, helmD = K.helmD, helmL = K.helmL;

  if (K.head === 'hair') {
    /* 헤어 캡 */
    R(9, 0, 6, 1, K.hair);
    R(8, 1, 8, 1, K.hair);
    R(7, 2, 9, 1, K.hair);
    R(7, 3, 10, 3, K.hair);
    R(7, 3, 3, 3, K.hairD);
    R(8, 1, 3, 1, K.hairD);
    R(15, 3, 2, 2, K.hairD);
    R(10, 0, 2, 1, K.hairD);
    /* 앞머리 */
    R(13, 5, 5, 1, K.hair);
    R(16, 6, 1, 1, K.hair);
    /* 뒷머리 */
    R(7, 6, 4, 4, K.hair);
    R(7, 6, 1, 4, K.hairD);
    R(10, 6, 1, 3, K.hairD);
    /* 얼굴 옆모습 */
    R(11, 6, 6, 7, K.skin);
    R(11, 6, 6, 1, K.skinL);
    R(11, 12, 7, 1, K.skinD);
    R(17, 7, 1, 5, K.skin);
    R(18, 9, 1, 2, K.skin);          /* 코 */
    R(18, 9, 1, 1, K.skinL);
    R(17, 10, 1, 1, K.skinD);
    R(14, 8, 2, 2, K.eye);
    R(14, 8, 1, 1, K.eyeL || '#5a6a86');
    R(14, 7, 2, 1, K.hairD);
    R(12, 9, 1, 3, K.skinD);
    R(15, 11, 2, 1, K.mouth);
    R(11, 6, 1, 3, K.hairD);
    return;
  }

  if (K.head === 'full') {
    R(9, 0, 6, 1, K.helm);
    R(8, 1, 7, 2, K.helm);
    R(7, 3, 10, 2, K.helm);
    R(7, 5, 11, 5, K.helm);
    R(7, 10, 10, 4, K.helm);
    R(8, 12, 8, 2, K.helmD);
    R(9, 1, 2, 2, K.helmL);
    R(7, 5, 1, 4, K.helmL);
    R(16, 4, 2, 7, K.helmD);
    R(12, 6, 6, 3, K.visor);
    R(13, 6, 3, 1, K.visorL);
    R(12, 8, 2, 1, K.visorD);
    R(9, 12, 5, 1, K.trimD);
    return;
  }

  /* ---------- 헬멧 · 캡 · 고글 ---------- */
  R(9, 0, 6, 1, K.helm);
  R(8, 1, 7, 1, K.helm);
  R(7, 2, 9, 2, K.helm);
  R(9, 1, 2, 1, K.helmL);
  R(7, 2, 2, 1, K.helmL);
  R(15, 3, 1, 1, K.helmD);
  /* 뒤통수 */
  R(6, 4, 6, 7, K.helm);
  R(6, 4, 1, 6, K.helmL);
  R(6, 10, 6, 1, K.helmD);
  R(8, 5, 3, 4, K.helmD);
  /* 바이저 챙 */
  R(11, 4, 8, 2, K.visor);
  R(12, 4, 4, 1, K.visorL);
  R(17, 5, 2, 1, K.visorD);
  R(11, 5, 2, 1, K.visorD);
  /* 얼굴 옆모습 */
  R(11, 6, 6, 7, K.skin);
  R(11, 6, 6, 1, K.skinL);
  R(11, 12, 7, 1, K.skinD);
  R(17, 7, 1, 5, K.skin);
  R(18, 9, 1, 2, K.skin);
  R(18, 9, 1, 1, K.skinL);
  R(17, 10, 1, 1, K.skinD);
  R(14, 8, 2, 2, K.eye);
  R(14, 8, 1, 1, K.eyeL || '#5a6a86');
  R(12, 9, 1, 3, K.skinD);
  R(15, 11, 2, 1, K.mouth);
  R(11, 6, 1, 4, K.helmD);
  /* 센터 스트라이프 */
  R(11, 0, 1, 4, K.trim);
  R(12, 1, 1, 2, K.trimD);
  R(11, 3, 2, 1, K.gold);

  if (K.head === 'goggle') {
    R(10, 6, 8, 3, K.helmD);
    R(11, 6, 7, 2, K.visor);
    R(11, 6, 3, 1, K.visorL);
    R(15, 7, 3, 1, K.visorD);
  }
  if (K.head === 'cap') {
    R(13, 5, 6, 1, K.helmD);
    R(11, 6, 6, 1, K.helm);
  }
}

/* ---------- 스프라이트 캐시 ---------- */
const personCache = new Map();

function personSprite(kind, dir, frame) {
  const f = clamp(frame | 0, 0, 3);
  const key = kind + '|' + dir + '|' + f;
  let hit = personCache.get(key);
  if (hit) return hit;
  const base = document.createElement('canvas');
  base.width = PW; base.height = PH;
  const g = base.getContext('2d');
  g.imageSmoothingEnabled = false;
  const K = RACER[kind] || RACER.player;

  if (dir === 'down' || dir === 'up') {
    paintFront(g, K, f, dir === 'up');
    paintHeadFront(g, K, dir === 'up');
  } else {
    paintSide(g, K, f);
  }
  outlineSprite(base);

  let out = base;
  if (dir === 'left') {
    out = document.createElement('canvas');
    out.width = PW; out.height = PH;
    const mg = out.getContext('2d');
    mg.imageSmoothingEnabled = false;
    mg.translate(PW, 0);
    mg.scale(-1, 1);
    mg.drawImage(base, 0, 0);
  }
  personCache.set(key, out);
  return out;
}

/* x,y = 스프라이트 좌상단 */
function drawPerson(x, y, dir, frame, kind) {
  const c = personSprite(kind, dir, frame);
  const px = Math.round(x), py = Math.round(y);
  ctx.fillStyle = 'rgba(16,24,16,0.26)';
  ctx.fillRect(px + 3, py + PH - 3, PW - 6, 2);
  ctx.fillRect(px + 5, py + PH - 1, PW - 10, 1);
  ctx.drawImage(c, px, py);
}

/* 큰 인물 (차박사 연출용) — 같은 스프라이트를 확대 */
function drawBigPerson(x, y, kind, scale) {
  const s = scale || 2;
  const c = personSprite(kind, 'down', 0);
  const prev = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, Math.round(x), Math.round(y), Math.round(PW * s), Math.round(PH * s));
  ctx.imageSmoothingEnabled = prev;
}

/* ---------------- 화면 전환 ---------------- */
function flash(color, dur) { G.flash = { color: color || '#ffffff', t: 0, dur: dur || 0.3 }; }
function shakeScreen(dur, mag) { G.shake = { t: 0, dur: dur || 0.3, mag: mag || 3 }; }

function drawDialog() {
  if (!G.dialog) return;
  const d = G.dialog;
  const x = 4, y = 96, w = 232, h = 60;
  panel(x, y, w, h);
  const lines = d.pages[d.page] || [];
  lines.slice(0, Math.floor(d.reveal)).forEach((ln, i) => {
    txt(ln, x + 10, y + 8 + i * 15, C.ink, 'left', 11);
  });
  if (d.done) {
    const bob = Math.sin(G.t * 7) > 0 ? 0 : 2;
    const cx = x + w - 14, cy = y + h - 12 + bob;
    ctx.fillStyle = '#c8433a';
    ctx.fillRect(cx, cy, 5, 1);
    ctx.fillRect(cx + 1, cy + 1, 3, 1);
    ctx.fillRect(cx + 2, cy + 2, 1, 1);
  }
  if (d.name) {
    panel(x + 4, y - 14, Math.max(44, measure(d.name, 11) + 18), 18, { fill: '#fdfaf0' });
    ctx.fillStyle = '#c8433a';
    ctx.fillRect(x + 6, y - 12, 2, 14);
    txt(d.name, x + 13, y - 9, '#6d3a8a');
  }
}

/* 영화식 레터박스 (스토리 연출) */
function drawCineBars(a) {
  const h = Math.round(18 * a);
  ctx.fillStyle = '#0b0a10';
  ctx.fillRect(0, 0, SCREEN_W, h);
  ctx.fillRect(0, SCREEN_H - h, SCREEN_W, h);
}
