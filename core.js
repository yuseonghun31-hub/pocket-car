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
  bag: { credits: 500, keys: { basic: 8, turbo: 0, master: 0 }, items: { booster: 4, tune: 0, fuel: 0 } },
  meta: { sound: true, started: false, badges: 0, champion: false, starter: null, steps: 0, story: {}, difficulty: 'normal', textSpeed: 2 },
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
    G.meta = Object.assign({ sound: true, started: false, badges: 0, champion: false, starter: null, steps: 0, story: {}, title: '', difficulty: 'normal', textSpeed: 2 }, meta);
  }
  if (!DIFFS[G.meta.difficulty]) G.meta.difficulty = 'normal';   /* 구 세이브 호환 */
  G.story = (meta && meta.story && typeof meta.story === 'object') ? meta.story : {};
  if (typeof syncLegendFlags === 'function') syncLegendFlags();

  /* --- 구 세이브 마이그레이션: 배지/챔피언 기록에서 스토리 진행 복원 --- */
  const b = G.meta.badges || 0;
  if (G.meta.champion) {
    ['rival1', 'gang1Done', 'badgeRoute', 'gangSparkDone', 'badgeCircuit', 'gangDozeDone', 'badgeOffroad', 'bossDone', 'champDone', 'ending']
      .forEach(k => { if (!G.story[k]) G.story[k] = true; });
    if ((G.meta.badges || 0) < 3) G.meta.badges = 3;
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
    if (c.boost !== 1) c.boost = 1;          /* 난이도 보정값이 세이브에 남아 있으면 정리 */
    const mx = maxHpOf(CARS_BY_ID[c.id], c.lv);
    if (typeof c.hp !== 'number' || c.hp > mx) c.hp = mx;
    if (c.hp < 0) c.hp = 0;
    c.hpMax = mx;
  });
}

/* ---------------- 자동차 인스턴스 ---------------- */
function statOf(base, lv) { return Math.floor(base * 2 * lv / 100) + 5; }
function maxHpOf(model, lv) { return Math.floor(model.stats.hp * 2 * lv / 100) + lv + 10; }

/* ---------------- 난이도 ----------------
   meta.difficulty: easy / normal / hard (기본 normal, 언제든 변경 가능)
   easy  : 적 공격력 ×0.75 · 아군 획득 EXP ×1.45
   hard  : 적 스탯 ×1.15 · 상금 ×1.3 · 관장·보스 AI가 최선수 위주로 선택
*/
const DIFFS = {
  easy: { key: 'easy', name: '쉬움', enemyAtk: 0.75, expGain: 1.45, prize: 1.0, enemyBoost: 1.0, aiSkill: 0.42 },
  normal: { key: 'normal', name: '보통', enemyAtk: 1.0, expGain: 1.0, prize: 1.0, enemyBoost: 1.0, aiSkill: 0.7 },
  hard: { key: 'hard', name: '어려움', enemyAtk: 1.0, expGain: 1.0, prize: 1.3, enemyBoost: 1.15, aiSkill: 0.94 },
};
const DIFF_ORDER = ['easy', 'normal', 'hard'];
function difficulty() { return DIFFS[G.meta && G.meta.difficulty] ? G.meta.difficulty : 'normal'; }
function diffCfg() { return DIFFS[difficulty()]; }
function setDifficulty(k) {
  if (!DIFFS[k]) return false;
  G.meta.difficulty = k;
  savePart('meta');
  return true;
}
function cycleDifficulty(dir) {
  const i = DIFF_ORDER.indexOf(difficulty());
  const n = (i + (dir >= 0 ? 1 : DIFF_ORDER.length - 1)) % DIFF_ORDER.length;
  setDifficulty(DIFF_ORDER[n]);
  return DIFF_ORDER[n];
}

/* ---------------- 대사 속도 ----------------
   meta.textSpeed: 1 느리게 · 2 보통 · 3 빠르게 (기본 보통)
*/
const TEXT_SPEEDS = { 1: { name: '느리게', mult: 0.65 }, 2: { name: '보통', mult: 1 }, 3: { name: '빠르게', mult: 1.8 } };
function textSpeed() { const v = G.meta && G.meta.textSpeed; return TEXT_SPEEDS[v] ? v : 2; }
function textSpeedMult() { return TEXT_SPEEDS[textSpeed()].mult; }

function newCar(id, lv) {
  const m = CARS_BY_ID[id];
  lv = clamp(lv || 1, 1, 99);
  const mx = maxHpOf(m, lv);
  return { id, lv, exp: 0, hp: mx, hpMax: mx };
}
function statsOf(car) {
  const m = CARS_BY_ID[car.id];
  const b = car.boost || 1;                 /* 난이도(어려움) 적 보정 */
  return {
    max: Math.floor(maxHpOf(m, car.lv) * b),
    atk: Math.floor(statOf(m.stats.atk, car.lv) * b),
    def: Math.floor(statOf(m.stats.def, car.lv) * b),
    spd: Math.floor(statOf(m.stats.spd, car.lv) * b),
  };
}
function modelOf(car) { return CARS_BY_ID[car.id]; }
/* ---------------- 경험치 ----------------
   expNeed: 포켓몬식 중후반 성장 곡선 (lv^2.35) — 초반은 가볍고 후반 폭주를 막는다.
   등급이 높을수록 같은 레벨에 더 많은 경험치가 필요하다 (C 0.9 ~ L 1.4).
*/
function expBase(lv) { return 4 * Math.pow(lv, 2.35) + 18 * lv; }
function expNeed(lv, grade) { return Math.max(1, Math.floor(expBase(lv) * gradeExpMult(grade || 'B'))); }
/* 종족값 기반 획득량: 등급이 높을수록(강할수록) 더 준다 */
function expYield(model) {
  return Math.max(1, Math.floor(carPower(model) / 8));
}
/* 초반 성장 가속 계수 — Lv.16 미만에서 획득 경험치를 올려 2~3판마다 레벨업이 되게 한다 */
function earlyExpMult(lv) {
  const v = lv || 1;
  if (v >= 16) return 1;
  return clamp(1 + (16 - v) * 0.08, 1, 2.2);
}
/* 파티 대기 차량 경험치 분배율(학습장치) — 출전 차가 얻은 경험치의 35%, 최소 3 */
const PARTY_EXP_SHARE = 0.35;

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

/* 로마자 · 숫자는 한국어 읽는 소리로 받침을 판단한다 (GT → '티' → 는) */
const JONG_LETTER = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 1, G: 0, H: 0, I: 0, J: 0, K: 0, L: 1, M: 1, N: 1, O: 0, P: 0, Q: 0, R: 1, S: 1, T: 0, U: 0, V: 0, W: 0, X: 1, Y: 0, Z: 0 };
const JONG_DIGIT = { 0: 1, 1: 1, 2: 0, 3: 1, 4: 0, 5: 0, 6: 1, 7: 1, 8: 1, 9: 0 };
function josa(word, pair) {
  const s = String(word).trim();
  const ch = s[s.length - 1] || '';
  const code = ch.charCodeAt(0);
  let hasJong = true;
  if (code >= 0xAC00 && code <= 0xD7A3) hasJong = ((code - 0xAC00) % 28) !== 0;
  else if (/[a-zA-Z]/.test(ch)) hasJong = !!JONG_LETTER[ch.toUpperCase()];
  else if (/[0-9]/.test(ch)) hasJong = !!JONG_DIGIT[ch];
  return hasJong ? pair[0] : pair[1];
}
const eun = w => w + josa(w, ['은', '는']);
const iGa = w => w + josa(w, ['이', '가']);
const eul = w => w + josa(w, ['을', '를']);
function measure(s, size) {
  setFont(size || 11);
  return ctx.measureText(s).width;
}

/* ---------------- 등급 배지 (C · B · A · S · L) ---------------- */
function gradeBadge(g, x, y, size) {
  const info = gradeInfo(g);
  const px = size || 7;
  const w = px + 4, h = px + 3;
  ctx.fillStyle = 'rgba(12,10,18,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  const gr = ctx.createLinearGradient(x, y, x, y + h);
  gr.addColorStop(0, shade(info.color, 0.20));
  gr.addColorStop(1, shade(info.color, -0.12));
  ctx.fillStyle = gr;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(x, y, w, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x, y + h - 1, w, 1);
  txt(g, x + w / 2, y + 1, info.ink, 'center', px);
  return w;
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
  if (opts.shadow !== false) shadowRect(x + 1, y + 1, w, h, 'rgba(10,8,16,0.30)');
  /* 테두리 */
  ctx.fillStyle = line;
  ctx.fillRect(x, y, w, h);
  /* 위·왼쪽 밝은 림 */
  ctx.fillStyle = shade(fill, 0.62);
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  /* 본문 */
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  /* 아래·오른쪽 안쪽 그늘로 도톰하게 */
  ctx.fillStyle = 'rgba(60,50,40,0.10)';
  ctx.fillRect(x + 2, y + h - 2, w - 4, 1);
  ctx.fillRect(x + w - 2, y + 2, 1, h - 4);
  /* 모서리 픽셀 */
  ctx.fillStyle = line;
  ctx.fillRect(x, y, 1, 1);
  ctx.fillRect(x + w - 1, y, 1, 1);
  ctx.fillRect(x, y + h - 1, 1, 1);
  ctx.fillRect(x + w - 1, y + h - 1, 1, 1);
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
    /* 휠 림 + 스포크 */
    P(cx - 1, cy, 1, 1, '#8a9198');
    P(cx + 1, cy, 1, 1, '#8a9198');
    P(cx, cy - 1, 1, 1, '#8a9198');
    P(cx, cy + 1, 1, 1, '#8a9198');
    P(cx, cy, 1, 1, '#d8dee6');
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

  /* 바디 반사광 — 지붕·보닛 위쪽 모서리에만 얇게 */
  rows.slice(0, 3).forEach((r, i) => {
    if (i === 0) P(r[1] + 2, r[0], Math.max(0, r[2] - r[1] - 3), 1, lite);
    else P(r[1] + 3, r[0], 2, 1, shade(body, 0.42));
  });
  P(bx1 - 8, 12, 3, 1, shade(body, 0.24));
  P(bx0 + 3, 12, 4, 1, shade(body, 0.18));

  /* 헤드라이트 · 테일라이트 발광 */
  if (px >= 2) {
    P(bx1 - 1, 10, 1, 1, '#fffbe0');
    P(bx1 - 3, 8, 5, 5, 'rgba(255,236,150,0.12)');
    P(bx1, 10, 2, 2, 'rgba(255,248,210,0.22)');
    P(bx0 - 1, 10, 1, 1, '#ff8e7a');
    P(bx0 - 2, 8, 4, 4, 'rgba(224,60,50,0.14)');
  }
  /* 머플러 배기구 */
  P(bx0 - 2, 16, 2, 1, '#4a5058');
  P(bx0 - 2, 15, 1, 1, '#8e959e');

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

/* ---------------- 픽셀 스프라이트: 인물 (24x30 · 역할별 고유 복장) ---------------- */
const PW = 24, PH = 30;
const INK = '#12121c';

/* 역할별 팔레트 — 외곽선(INK) + 2~3단 명암(suitL/suit/suitD) */
const RACER = {
  /* 주인공 — 화이트/블루 F1 레이싱 슈트 + 화이트 헬멧 */
  player: {
    suit: '#eef2f8', suitD: '#b8c4d8', suitL: '#ffffff',
    pant: '#2a4a8a', pantD: '#17305e', pantL: '#4a6fb8',
    trim: '#2f6fe0', trimD: '#1a48a0', trimL: '#7fb0ff',
    gold: '#ffb347', goldD: '#c9842a',
    head: 'helmet', helm: '#eef2f8', helmD: '#b8c4d8', helmL: '#ffffff',
    visor: '#1e3a6a', visorD: '#0e2040', visorL: '#9fd4ff',
    hair: '#2b2119', hairD: '#170f08',
    skin: '#f4c69c', skinD: '#cd9367', skinL: '#ffe0ba',
    mouth: '#a8523c', eye: '#1c1a24',
    boot: '#1c2440', bootD: '#0b1020', bootL: '#3c4a70', glove: '#23304a',
    belt: '#1a2a50', buckle: '#ffd45e',
  },
  /* 라이벌 준 — 다크블루/네온그린 레이싱 재킷 + 뾰족한 헤어 */
  rival: {
    suit: '#22315e', suitD: '#121c3a', suitL: '#3d5390',
    pant: '#2a2c38', pantD: '#15161e', pantL: '#424552',
    trim: '#a6f04a', trimD: '#5f9a1e', trimL: '#e0ffa8',
    gold: '#cfe0f4', goldD: '#8090b8',
    head: 'spiky', helm: '#22315e', helmD: '#121c3a', helmL: '#3d5390',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#2c1e13', hairD: '#160d06', band: '#a6f04a',
    skin: '#f2c096', skinD: '#cb9066', skinL: '#ffdcb4',
    mouth: '#a2503a', eye: '#1c1a24',
    boot: '#1c1e27', bootD: '#0b0c10', bootL: '#3c4050', glove: '#23262f',
    belt: '#191a21', buckle: '#a6f04a',
  },
  /* 차박사 — 흰 연구원 가운 + 안경 + 클립보드 */
  prof: {
    suit: '#eef1f6', suitD: '#b4bccb', suitL: '#ffffff',
    pant: '#48505f', pantD: '#2b313c', pantL: '#6a7484',
    trim: '#2f6fb8', trimD: '#1d4d86', trimL: '#7fb4e8',
    gold: '#d8dde8', goldD: '#9aa2b2',
    head: 'glasses', helm: '#cfd3dc', helmD: '#98a0ad', helmL: '#f2f5fa',
    visor: '#28405f', visorD: '#16233a', visorL: '#9fd0f2',
    hair: '#cfd3dc', hairD: '#98a0ad',
    skin: '#f2c096', skinD: '#cb9165', skinL: '#ffdcb4',
    mouth: '#a8513c', eye: '#1c1a24',
    boot: '#3a4050', bootD: '#22262e', bootL: '#5a6270', glove: '#2b303c',
    belt: '#2b303c', buckle: '#c8ceda',
    coat: 1, hold: 'clip', acc: '#2f6fb8', accL: '#7fb4e8',
  },
  /* 블랙피스톤 조무래기 — 올블랙 정비복 + 붉은 BP 마크 + 선글라스 */
  grunt: {
    suit: '#26272e', suitD: '#131418', suitL: '#40424e',
    pant: '#22232a', pantD: '#101115', pantL: '#3a3c46',
    trim: '#e0243a', trimD: '#8e0f1f', trimL: '#ff6072',
    gold: '#e0243a', goldD: '#8e0f1f',
    head: 'shades', helm: '#1d1e26', helmD: '#0c0d12', helmL: '#353742',
    visor: '#d81f30', visorD: '#7a0f1c', visorL: '#ff7a86',
    hair: '#1a1618', hairD: '#0d0b0c',
    skin: '#e8bc94', skinD: '#bd9068', skinL: '#ffd4a8',
    mouth: '#8a4038', eye: '#14141a',
    boot: '#111116', bootD: '#07070a', bootL: '#2c2d38', glove: '#1a1b22',
    belt: '#111116', buckle: '#e0243a',
    overall: 1, cloth: '#1c1d24', clothD: '#0e0f13', clothL: '#2e3038', mark: 'BP', acc: '#e0243a',
  },
  /* 간부 스파크 — 번개 옐로 아머드 재킷 + 고글 */
  execSpark: {
    suit: '#e8c23a', suitD: '#a8861a', suitL: '#ffe27a',
    pant: '#2b2c34', pantD: '#15161b', pantL: '#43454f',
    trim: '#26272e', trimD: '#131418', trimL: '#4a4c58',
    gold: '#fff0a8', goldD: '#c8a02e',
    head: 'goggle', helm: '#26272e', helmD: '#131418', helmL: '#4a4c58',
    visor: '#ffe14a', visorD: '#a8861a', visorL: '#fff6b8',
    hair: '#2a2118', hairD: '#150e08',
    skin: '#e9b88c', skinD: '#c08a5e', skinL: '#fbcf9e',
    mouth: '#a04c38', eye: '#1c1a24',
    boot: '#1c1e27', bootD: '#0b0c10', bootL: '#3c4050', glove: '#26272e',
    belt: '#191a21', buckle: '#ffe14a',
    mark: 'bolt', acc: '#26272e', accL: '#fff6b8',
  },
  /* 간부 불도저 — 중장비 오렌지 아머드 재킷 + 안전모 */
  execDoze: {
    suit: '#e8781f', suitD: '#a84e0c', suitL: '#ffa24c',
    pant: '#3a3630', pantD: '#211f1b', pantL: '#57524a',
    trim: '#2c2e37', trimD: '#15161b', trimL: '#5a5e6a',
    gold: '#ffd45e', goldD: '#c29a26',
    head: 'hardhat', helm: '#f0c040', helmD: '#b08a18', helmL: '#ffe89a',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#3a2a1a', hairD: '#211608',
    skin: '#dcac80', skinD: '#b8825a', skinL: '#f7cba0',
    mouth: '#9a4a36', eye: '#1c1a24',
    boot: '#2a2a30', bootD: '#14141a', bootL: '#4a4a54', glove: '#2a2a30',
    belt: '#1b1d24', buckle: '#ffd45e',
    mark: 'stripe', acc: '#2c2e37', accL: '#ffd45e',
  },
  /* 두목 피스톤 — 롱코트 + 붉은 망토/깃 + 선글라스 */
  boss: {
    suit: '#1b1c24', suitD: '#0b0c11', suitL: '#343643',
    pant: '#151620', pantD: '#08090d', pantL: '#2a2c38',
    trim: '#b81f2c', trimD: '#6e0f18', trimL: '#ff5468',
    gold: '#b81f2c', goldD: '#6e0f18',
    head: 'shades', helm: '#1b1c24', helmD: '#0b0c11', helmL: '#343643',
    visor: '#c41230', visorD: '#6e0f18', visorL: '#ff6a7a',
    hair: '#d8d4c8', hairD: '#a8a498',
    skin: '#e0b48c', skinD: '#b8885e', skinL: '#f7cf9e',
    mouth: '#8a4038', eye: '#14141a',
    boot: '#111116', bootD: '#07070a', bootL: '#2c2d38', glove: '#16171d',
    belt: '#0f1014', buckle: '#b81f2c',
    coat: 2, cape: 1, capeC: '#a5151f', capeD: '#6e0f18', capeL: '#d83542',
    mark: 'BP', acc: '#b81f2c', accL: '#ff5468',
  },
  /* 국도 관장 광수 — 투어링 재킷(에메랄드/골드) */
  leaderRoute: {
    suit: '#17936b', suitD: '#0d684a', suitL: '#32c796',
    pant: '#2a3038', pantD: '#151a20', pantL: '#454d58',
    trim: '#e9c45c', trimD: '#a9822a', trimL: '#fff0b8',
    gold: '#e9c45c', goldD: '#a9822a',
    head: 'cap', helm: '#17936b', helmD: '#0d684a', helmL: '#3cd39e',
    visor: '#1d3a48', visorD: '#11232c', visorL: '#9fe0e8',
    hair: '#241c14', hairD: '#140e08',
    skin: '#e9b88c', skinD: '#c08a5e', skinL: '#fbcf9e',
    mouth: '#a04c38', eye: '#1c1a24',
    boot: '#20242c', bootD: '#0f1116', bootL: '#3e4450', glove: '#232a30',
    belt: '#1b2028', buckle: '#e9c45c', mark: 'zip',
  },
  /* 서킷 관장 태훈 — 샴페인 골드 레이싱 슈트 */
  leaderCircuit: {
    suit: '#e2cd96', suitD: '#a8925c', suitL: '#fbf3d2',
    pant: '#cbb47c', pantD: '#8f7a46', pantL: '#efe0b4',
    trim: '#fbf7ea', trimD: '#c9c0a4', trimL: '#ffffff',
    gold: '#8a6a1a', goldD: '#5e4710',
    head: 'helmet', helm: '#e2cd96', helmD: '#a8925c', helmL: '#fbf3d2',
    visor: '#4a3a1e', visorD: '#2a2010', visorL: '#e8d090',
    hair: '#2a2118', hairD: '#170f08',
    skin: '#f2c096', skinD: '#cb9165', skinL: '#ffdcb4',
    mouth: '#a8513c', eye: '#1c1a24',
    boot: '#20242c', bootD: '#0f1116', bootL: '#3e4450', glove: '#2b303c',
    belt: '#2a2620', buckle: '#fbf7ea', mark: 'stripe',
  },
  /* 험로 관장 민수 — 사막 오프로드 조끼 + 모자 */
  leaderOffroad: {
    suit: '#c9a86c', suitD: '#96773f', suitL: '#e8d0a0',
    pant: '#5a5444', pantD: '#322e24', pantL: '#7d765f',
    trim: '#8a5a2a', trimD: '#5a3715', trimL: '#c08a4a',
    gold: '#ffd45e', goldD: '#c29a26',
    head: 'hat', helm: '#8a6a44', helmD: '#5a4128', helmL: '#b08a5c',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#3a2a1a', hairD: '#211608',
    skin: '#dcac80', skinD: '#b8825a', skinL: '#f7cba0',
    mouth: '#9a4a36', eye: '#1c1a24',
    boot: '#2a2a30', bootD: '#14141a', bootL: '#4a4a54', glove: '#6a5236',
    belt: '#3a3020', buckle: '#ffd45e',
    vest: 1, cloth: '#e8c48a', clothD: '#b08a5a', clothL: '#ffe0b0',
  },
  /* 항구 관장 해랑 — 바다빛 재킷 + 노을색 스카프, 긴 머리 */
  leaderCoast: {
    suit: '#1f6f8c', suitD: '#114656', suitL: '#4a9cba',
    pant: '#1b5a72', pantD: '#0e3a4c', pantL: '#3f86a0',
    trim: '#ffb347', trimD: '#c9842a', trimL: '#ffe0a8',
    gold: '#ffd45e', goldD: '#c29a26',
    head: 'hair', helm: '#1f6f8c', helmD: '#114656', helmL: '#4a9cba',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#2a3a52', hairD: '#15202e',
    skin: '#f4c69c', skinD: '#cd9367', skinL: '#ffe0ba',
    mouth: '#a8523c', eye: '#1c1a24',
    boot: '#1a2a34', bootD: '#0b161c', bootL: '#35505e', glove: '#23303a',
    belt: '#12303c', buckle: '#ffd45e',
  },
  /* 챔피언 차신 — 블랙&골드 챔피언 슈트 + 월계관 */
  champ: {
    suit: '#23242c', suitD: '#101117', suitL: '#3e404c',
    pant: '#1e1f26', pantD: '#0c0d12', pantL: '#363845',
    trim: '#e9c45c', trimD: '#a9822a', trimL: '#fff2b8',
    gold: '#e9c45c', goldD: '#a9822a',
    head: 'helmet', helm: '#23242c', helmD: '#101117', helmL: '#3e404c',
    visor: '#e9c45c', visorD: '#8a6a1a', visorL: '#fff2b8',
    hair: '#20202a', hairD: '#101018',
    skin: '#e9b88c', skinD: '#c08a5e', skinL: '#fbcf9e',
    mouth: '#a04c38', eye: '#1c1a24',
    boot: '#101117', bootD: '#06060a', bootL: '#2e303c', glove: '#1a1a22',
    belt: '#101117', buckle: '#e9c45c',
    laurel: 1, mark: 'stripe',
  },
  /* 정비사 — 파란 오버롤 + 캡 */
  mechanic: {
    suit: '#3a5a9a', suitD: '#223a6c', suitL: '#5a7ec2',
    pant: '#35538f', pantD: '#1e3363', pantL: '#5377b8',
    trim: '#e8e2cc', trimD: '#bdb69c', trimL: '#ffffff',
    gold: '#e8b04a', goldD: '#a87c22',
    head: 'cap', helm: '#3a5a9a', helmet: '#3a5a9a', helmD: '#223a6c', helmL: '#5a7ec2',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#2e2620', hairD: '#191310',
    skin: '#eec096', skinD: '#c78f64', skinL: '#fbcf9e',
    mouth: '#a2503a', eye: '#1c1a24',
    boot: '#2a2622', bootD: '#151210', bootL: '#4a443c', glove: '#2a2a2e',
    belt: '#1b1d24', buckle: '#c8c2aa',
    overall: 1, cloth: '#3a5a9a', clothD: '#223a6c', clothL: '#5a7ec2', hold: 'wrench',
  },
  /* 상점 점원 — 앞치마 + 미소 */
  clerk: {
    suit: '#3f7a5a', suitD: '#26553c', suitL: '#5fa880',
    pant: '#2f333c', pantD: '#191c22', pantL: '#4a4f5a',
    trim: '#f0e6cc', trimD: '#c4bda2', trimL: '#ffffff',
    gold: '#e8b04a', goldD: '#a87c22',
    head: 'hair', helm: '#3f7a5a', helmD: '#26553c', helmL: '#5fa880',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#4a3020', hairD: '#241608',
    skin: '#f2c69e', skinD: '#cb9569', skinL: '#ffe0ba',
    mouth: '#b0503a', eye: '#1c1a24',
    boot: '#24262c', bootD: '#121318', bootL: '#42444e', glove: '#2a2a2e',
    belt: '#1b1d24', buckle: '#f0e6cc',
    apron: 1, cloth: '#f0e6cc', clothD: '#c4bda2', clothL: '#fffaf0', smile: 1,
  },
  /* 마을 주민 — 피트 크루 점프슈트(네이비) */
  villager: {
    suit: '#33477e', suitD: '#1d2b52', suitL: '#546ead',
    pant: '#2d3f70', pantD: '#182449', pantL: '#4a639c',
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
    pant: '#26695f', pantD: '#124039', pantL: '#45a196',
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
  /* 마을 아이 — 노란 티셔츠 + 모자 */
  kid: {
    suit: '#e8b04a', suitD: '#b07f22', suitL: '#ffd47a',
    pant: '#3a5a8a', pantD: '#22395c', pantL: '#5578ab',
    trim: '#3f6fb8', trimD: '#224a86', trimL: '#7fb0e8',
    gold: '#e8e2cc', goldD: '#b0a98c',
    head: 'cap', helm: '#3f6fb8', helmD: '#224a86', helmL: '#7fb0e8',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#4a3020', hairD: '#241608',
    skin: '#f7cfa4', skinD: '#d09c70', skinL: '#ffe8c4',
    mouth: '#b0503a', eye: '#1c1a24',
    boot: '#3a3a44', bootD: '#1e1e26', bootL: '#5a5a66', glove: '#3a3a44',
    belt: '#3a3a44', buckle: '#e8e2cc',
  },
  /* 월드 그랑프리 — 모나코 챔피언 샤를 (아이보리 수트 + 선글라스) */
  gpMonaco: {
    suit: '#f2efe6', suitD: '#c8c0a8', suitL: '#ffffff',
    pant: '#333846', pantD: '#1b1f2a', pantL: '#545b70',
    trim: '#c8102e', trimD: '#8a0a1e', trimL: '#ff6a7a',
    gold: '#e9c45c', goldD: '#a9822a',
    head: 'shades', helm: '#f2efe6', helmD: '#c8c0a8', helmL: '#ffffff',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#2a2018', hairD: '#150e08',
    skin: '#f2c69e', skinD: '#cb9569', skinL: '#ffe0ba',
    mouth: '#a2503a', eye: '#1c1a24',
    boot: '#1e2230', bootD: '#0f1118', bootL: '#3e4458', glove: '#e8e2d0',
    belt: '#1a1d28', buckle: '#e9c45c',
  },
  /* 월드 그랑프리 — 뉘르부르크 챔피언 한스 (숲색 재킷 + 캡) */
  gpNurburg: {
    suit: '#3f6a3a', suitD: '#25441f', suitL: '#679a5a',
    pant: '#3a3a2e', pantD: '#1e1e16', pantL: '#5c5c4a',
    trim: '#e8dcc0', trimD: '#b8ac8c', trimL: '#ffffff',
    gold: '#e8b04a', goldD: '#a87c22',
    head: 'cap', helm: '#3f6a3a', helmD: '#25441f', helmL: '#679a5a',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#5a4630', hairD: '#2e2316',
    skin: '#f2c69e', skinD: '#cb9569', skinL: '#ffe0ba',
    mouth: '#a2503a', eye: '#1c1a24',
    boot: '#2a2620', bootD: '#14120e', bootL: '#4a4438', glove: '#3a3a2e',
    belt: '#2a2a20', buckle: '#e8dcc0',
  },
  /* 월드 그랑프리 — 도쿄 챔피언 렌 (네온 보라 + 뻗친 머리) */
  gpTokyo: {
    suit: '#2a2350', suitD: '#171238', suitL: '#4a3f8a',
    pant: '#232044', pantD: '#110f2a', pantL: '#403a78',
    trim: '#3ff2e0', trimD: '#1aa898', trimL: '#b8fff6',
    gold: '#ff5fb0', goldD: '#b83a80',
    head: 'spiky', helm: '#2a2350', helmD: '#171238', helmL: '#4a3f8a',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#1a1a2e', hairD: '#0c0c18', band: '#3ff2e0',
    skin: '#f4c89e', skinD: '#cd976b', skinL: '#ffe2bc',
    mouth: '#a2503a', eye: '#1c1a24',
    boot: '#141426', bootD: '#0a0a14', bootL: '#2c2c48', glove: '#232044',
    belt: '#171238', buckle: '#3ff2e0',
  },
  /* 월드 그랑프리 — 라스베이거스 챔피언 잭 (카우보이 모자 + 골드) */
  gpVegas: {
    suit: '#3a2c4a', suitD: '#1e1528', suitL: '#5a4870',
    pant: '#2a2438', pantD: '#151022', pantL: '#48405e',
    trim: '#ffd45e', trimD: '#c29a26', trimL: '#fff2b8',
    gold: '#ffd45e', goldD: '#c29a26',
    head: 'hat', helm: '#e8dcc0', helmD: '#b8ac8c', helmL: '#fff6e0',
    visor: '#213a63', visorD: '#12203a', visorL: '#a8d4f4',
    hair: '#3a2a1a', hairD: '#211608',
    skin: '#f2c69e', skinD: '#cb9569', skinL: '#ffe0ba',
    mouth: '#a2503a', eye: '#1c1a24',
    boot: '#2a2030', bootD: '#14101a', bootL: '#4a3a52', glove: '#2a2438',
    belt: '#1e1528', buckle: '#ffd45e',
  },
  /* 세계 챔피언 슈마허 — 빨간 레이싱 슈트 + 월계관 */
  worldChamp: {
    suit: '#c8241c', suitD: '#8f1712', suitL: '#f04a3a',
    pant: '#1e1e28', pantD: '#0e0e16', pantL: '#34344a',
    trim: '#e9c45c', trimD: '#a9822a', trimL: '#fff2b8',
    gold: '#e9c45c', goldD: '#a9822a',
    head: 'helmet', helm: '#c8241c', helmD: '#8f1712', helmL: '#f04a3a',
    visor: '#1e3a6a', visorD: '#0e2040', visorL: '#9fd4ff',
    hair: '#2a2118', hairD: '#150e08',
    skin: '#f2c69e', skinD: '#cb9569', skinL: '#ffe0ba',
    mouth: '#a2503a', eye: '#1c1a24',
    boot: '#1a1d28', bootD: '#0c0e16', bootL: '#384058', glove: '#2a1d1a',
    belt: '#1a1d28', buckle: '#e9c45c', laurel: 1,
  },
};
/* 구 세이브·옛 맵 스프라이트 이름 호환 별칭 */
RACER.doc = RACER.prof;
RACER.gang = RACER.grunt;
RACER.gym1 = RACER.leaderRoute;
RACER.gym2 = RACER.leaderCircuit;
RACER.gym3 = RACER.leaderOffroad;
RACER.racer = RACER.leaderRoute;
RACER.ranger = RACER.leaderOffroad;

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
  const B = (f === 1 || f === 3) ? -1 : 0;
  const sw = f === 1 ? 1 : (f === 3 ? -1 : 0);
  const t = 13 + B;

  /* ---------- 망토 (몸 뒤) ---------- */
  if (K.cape) {
    if (back) {
      R(5, t - 1, 14, 13, K.capeC);
      R(6, t - 1, 12, 11, K.capeL || K.capeC);
      R(9, t + 2, 1, 9, K.capeD);
      R(14, t + 1, 1, 10, K.capeD);
      R(5, t + 11, 14, 2, K.capeD);
    } else {
      R(1, t, 3, 15, K.capeC);
      R(20, t, 3, 15, K.capeC);
      R(1, t, 1, 15, K.capeL || K.capeC);
      R(22, t, 1, 15, K.capeD);
      R(0, t + 13, 4, 2, K.capeD);
      R(20, t + 13, 4, 2, K.capeD);
      R(5, t, 2, 2, K.capeC);
      R(17, t, 2, 2, K.capeC);
    }
  }

  /* ---------- 다리 ---------- */
  const pC = K.pant || K.suit, pD = K.pantD || K.suitD, pL = K.pantL || K.suitL;
  [[7, f === 1 ? 2 : 0], [13, f === 3 ? 2 : 0]].forEach(([x, lift]) => {
    const top = 22 + B;
    const h = 8 - B - lift;
    R(x, top, 4, h, pD);
    R(x, top, 3, h - 2, pC);
    R(x + 2, top, 1, h - 2, pD);
    R(x, top, 3, 1, pL);
    R(x, top + 1, 1, h - 4, pD);
    R(x - 1, top + h - 2, 5, 2, K.boot);
    R(x - 1, top + h - 2, 3, 1, K.bootL || K.boot);
    R(x - 1, top + h - 1, 5, 1, K.bootD);
    R(x, top + h - 3, 1, 1, K.gold);
  });

  /* ---------- 몸통 ---------- */
  R(9, t, 6, 1, K.suitD);
  R(11, t, 2, 1, K.trimD);
  R(5, t + 1, 14, 2, K.suit);
  R(6, t + 1, 12, 1, K.suitL);
  R(5, t + 1, 1, 2, K.suitD);
  R(18, t + 1, 1, 2, K.suitD);
  R(6, t + 3, 12, 5, K.suit);
  R(6, t + 3, 1, 5, K.suitL);
  R(17, t + 3, 1, 5, K.suitD);
  R(11, t + 1, 1, 7, K.trimL);
  R(12, t + 1, 1, 7, K.trimD);
  R(11, t + 4, 2, 1, K.gold);
  R(7, t + 8, 10, 2, K.belt);
  R(7, t + 8, 10, 1, shade(K.belt, 0.2));
  R(11, t + 8, 2, 2, K.buckle);
  R(11, t + 8, 1, 1, K.trimL);

  /* ---------- 복장별 디테일 ---------- */
  if (K.coat) {
    /* 롱코트: 허리 아래로 길게 떨어지는 자락 */
    R(4, t + 8, 16, 9, K.suit);
    R(4, t + 8, 1, 9, K.suitL);
    R(19, t + 8, 1, 9, K.suitD);
    R(4, t + 15, 16, 2, K.suitD);
    R(11, t + 8, 2, 9, K.trimD);
    R(11, t + 8, 1, 9, K.trimL);
    R(6, t + 3, 2, 8, K.trimD);
    R(16, t + 3, 2, 8, K.trimD);
    R(7, t + 9, 3, 1, K.suitD);
    R(14, t + 9, 3, 1, K.suitD);
    if (K.coat === 2) {
      R(4, t + 1, 16, 2, K.suitD);
      R(3, t + 1, 2, 3, K.trim);
      R(19, t + 1, 2, 3, K.trim);
      R(10, t + 1, 4, 1, K.trim);
    }
  }
  if (K.apron) {
    R(8, t + 7, 8, 5, K.cloth);
    R(8, t + 7, 8, 1, K.clothL || K.cloth);
    R(8, t + 11, 8, 1, K.clothD || K.cloth);
    R(9, t + 3, 1, 4, K.cloth);
    R(14, t + 3, 1, 4, K.cloth);
    R(12, t + 9, 2, 1, K.clothD || K.cloth);
  }
  if (K.vest) {
    R(7, t + 3, 10, 5, K.cloth || K.suit);
    R(7, t + 3, 10, 1, K.clothL || K.suit);
    R(9, t + 4, 3, 2, K.clothD || K.suitD);
    R(13, t + 4, 3, 2, K.clothD || K.suitD);
    R(11, t + 3, 2, 5, K.trimD);
  }
  if (K.overall) {
    R(8, t + 3, 8, 5, K.cloth);
    R(8, t + 3, 8, 1, K.clothL || K.cloth);
    R(9, t + 4, 2, 1, K.clothD || K.cloth);
    R(13, t + 4, 2, 1, K.clothD || K.cloth);
    R(7, t + 1, 1, 4, K.cloth);
    R(16, t + 1, 1, 4, K.cloth);
    R(11, t + 4, 2, 2, K.buckle);
  }
  if (K.mark === 'BP') {
    R(11, t + 3, 7, 5, K.suitD);
    const ac = K.accL || K.acc;
    const GB = ['110', '101', '110', '101', '110'];
    const GP = ['110', '101', '110', '100', '100'];
    GB.forEach((row, yy) => { for (let i = 0; i < 3; i++) if (row[i] === '1') R(11 + i, t + 3 + yy, 1, 1, ac); });
    GP.forEach((row, yy) => { for (let i = 0; i < 3; i++) if (row[i] === '1') R(15 + i, t + 3 + yy, 1, 1, ac); });
  }
  if (K.mark === 'bolt') {
    R(14, t + 3, 3, 5, K.suitD);
    R(15, t + 3, 1, 2, K.accL);
    R(14, t + 4, 2, 1, K.accL);
    R(14, t + 5, 1, 2, K.accL);
    R(13, t + 6, 2, 1, K.accL);
  }
  if (K.mark === 'stripe') {
    R(7, t + 3, 2, 5, K.trim);
    R(7, t + 3, 1, 5, K.trimL);
    R(15, t + 3, 2, 5, K.trimD);
    R(12, t + 6, 3, 1, K.trim);
  }
  if (K.laurel) {
    R(6, t + 2, 3, 1, K.gold);
    R(5, t + 3, 1, 2, K.gold);
    R(9, t + 2, 1, 1, K.goldD || K.gold);
    R(15, t + 2, 3, 1, K.gold);
    R(18, t + 3, 1, 2, K.gold);
    R(11, t + 5, 2, 1, K.gold);
    R(10, t + 6, 1, 1, K.goldD || K.gold);
    R(13, t + 6, 1, 1, K.goldD || K.gold);
  }

  if (back) {
    R(7, t + 3, 10, 3, K.suitD);
    R(8, t + 3, 8, 2, K.suit);
    R(9, t + 3, 2, 2, K.trimD);
    R(12, t + 3, 3, 1, K.trimD);
    R(13, t + 4, 1, 1, K.gold);
  } else {
    R(7, t + 3, 3, 2, K.trimD);
    R(7, t + 3, 3, 1, K.trimL);
    R(8, t + 4, 1, 1, K.gold);
    R(14, t + 6, 3, 2, K.goldD);
    R(15, t + 6, 1, 1, K.gold);
  }

  /* ---------- 팔 ---------- */
  const armC = K.vest ? (K.cloth || K.suit) : K.suit;
  const armD = K.vest ? (K.clothD || K.suitD) : K.suitD;
  const armL = K.vest ? (K.clothL || K.suitL) : K.suitL;
  const ay = t + 2;
  R(2, ay + sw, 4, 8, armC);
  R(2, ay + sw, 1, 8, armL);
  R(5, ay + sw, 1, 8, armD);
  R(2, ay + sw, 4, 1, armL);
  R(2, ay + sw + 1, 4, 1, armD);
  R(2, ay + sw + 6, 4, 2, K.glove);
  R(2, ay + sw + 6, 4, 1, armD);
  R(18, ay - sw, 4, 8, armC);
  R(18, ay - sw, 1, 8, armL);
  R(21, ay - sw, 1, 8, armD);
  R(18, ay - sw, 4, 1, armL);
  R(18, ay - sw + 1, 4, 1, armD);
  R(18, ay - sw + 6, 4, 2, K.glove);
  R(18, ay - sw + 6, 4, 1, armD);
  R(5, ay + 2, 1, 5, INK);
  R(18, ay + 2, 1, 5, INK);

  /* ---------- 손에 든 도구 ---------- */
  if (K.hold === 'clip' && !back) {
    R(15, t + 6, 6, 7, '#e8e2cc');
    R(15, t + 6, 6, 1, '#a8a290');
    R(16, t + 4, 4, 2, '#6f7480');
    R(17, t + 3, 2, 1, '#c8ccd4');
    R(16, t + 9, 4, 1, '#7f8a9a');
    R(16, t + 11, 3, 1, '#7f8a9a');
    R(21, t + 7, 1, 4, '#4a4f5a');
  }
  if (K.hold === 'wrench' && !back) {
    R(17, t + 7, 2, 6, '#b8bec8');
    R(17, t + 7, 1, 6, '#e0e6ee');
    R(16, t + 6, 4, 1, '#9aa2ae');
    R(16, t + 5, 1, 1, '#9aa2ae');
    R(19, t + 5, 1, 1, '#9aa2ae');
    R(17, t + 12, 2, 1, '#7a828e');
  }
}

/* ---------- 정면 머리 ---------- */
function paintHeadFront(g, K, back) {
  const R = (x, y, w, h, c) => rect(g, x, y, w, h, c);

  /* ---------- 머리카락 계열 ---------- */
  if (K.head === 'hair' || K.head === 'spiky' || K.head === 'glasses' || K.head === 'shades') {
    if (K.head === 'spiky') {
      R(10, 0, 4, 1, K.hair);
      R(9, 1, 6, 1, K.hair);
      R(11, 0, 1, 1, K.hairD);
      R(8, 2, 9, 1, K.hair);
      R(7, 3, 11, 2, K.hair);
      R(6, 4, 2, 2, K.hair);
      R(16, 4, 2, 2, K.hairD);
      R(9, 2, 2, 1, K.hairL || shade(K.hair, 0.18));
      R(13, 2, 3, 1, K.hairD);
      R(6, 2, 1, 1, K.hair);
      R(17, 1, 1, 2, K.hair);
      R(6, 6, 2, 4, K.hair);
      R(17, 6, 2, 4, K.hair);
      R(6, 9, 1, 2, K.hairD);
      R(17, 9, 1, 2, K.hairD);
    } else {
      R(10, 0, 4, 1, K.hair);
      R(9, 1, 6, 1, K.hair);
      R(8, 2, 9, 2, K.hair);
      R(7, 4, 11, 2, K.hair);
      R(7, 4, 3, 3, K.hairD);
      R(15, 4, 3, 1, K.hairD);
      R(6, 2, 1, 3, K.hair);
      R(18, 2, 1, 3, K.hair);
      R(9, 1, 2, 1, K.hairD);
      R(14, 0, 1, 1, K.hairD);
      R(6, 6, 2, 4, K.hair);
      R(17, 6, 2, 4, K.hair);
      R(6, 9, 1, 2, K.hairD);
      R(17, 9, 1, 2, K.hairD);
      R(7, 5, 2, 1, K.hairD);
      R(15, 5, 2, 1, K.hairD);
      R(10, 2, 3, 1, shade(K.hair, 0.16));
    }
    if (K.band) {
      R(7, 4, 11, 1, K.band);
      R(7, 4, 4, 1, shade(K.band, 0.3));
      R(16, 4, 2, 1, shade(K.band, -0.3));
    }
    if (back) {
      R(7, 3, 11, 9, K.hair);
      R(8, 3, 9, 1, shade(K.hair, 0.18));
      R(9, 4, 7, 1, shade(K.hair, 0.12));
      R(7, 9, 11, 3, K.hairD);
      R(9, 12, 7, 1, K.skinD);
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
    R(9, 8, 1, 1, '#6a7a96');
    R(14, 8, 1, 1, '#6a7a96');
    R(11, 9, 2, 1, K.skinD);
    R(10, 11, 3, 1, K.mouth);
    R(8, 10, 1, 2, K.skinD);
    R(16, 10, 1, 2, K.skinD);
    if (K.head === 'glasses') {
      R(8, 7, 10, 1, '#3a4050');
      R(8, 8, 4, 3, '#6a7280');
      R(14, 8, 4, 3, '#6a7280');
      R(9, 8, 2, 1, '#cfe4f2');
      R(15, 8, 2, 1, '#cfe4f2');
      R(12, 8, 1, 1, '#3a4050');
      R(7, 8, 1, 1, '#3a4050');
      R(18, 8, 1, 1, '#3a4050');
    }
    if (K.head === 'shades') {
      R(7, 7, 12, 4, '#191a22');
      R(8, 8, 4, 2, '#3a4054');
      R(14, 8, 4, 2, '#3a4054');
      R(9, 8, 2, 1, '#7a8aa8');
      R(15, 8, 1, 1, '#7a8aa8');
      R(12, 7, 2, 1, '#0e0f14');
      R(9, 12, 7, 1, K.skinD);
    }
    if (K.smile) {
      R(9, 11, 5, 1, K.mouth);
      R(9, 10, 1, 1, K.mouth);
      R(13, 10, 1, 1, K.mouth);
    }
    return;
  }

  if (K.head === 'full') {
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

  if (K.head === 'hat') {
    /* 사막 모자 — 넓은 챙 + 둥근 왕관 */
    R(9, 0, 6, 1, K.helm);
    R(8, 1, 8, 1, K.helm);
    R(7, 2, 10, 4, K.helm);
    R(8, 2, 3, 2, K.helmL || K.helm);
    R(9, 5, 6, 1, K.trimD);
    R(3, 6, 18, 2, K.helm);
    R(3, 6, 18, 1, K.helmD);
    R(3, 7, 18, 1, K.helmD);
    R(7, 8, 10, 6, K.skin);
    R(7, 8, 10, 1, K.skinD);
    R(8, 10, 2, 2, K.eye);
    R(14, 10, 2, 2, K.eye);
    R(11, 11, 2, 1, K.skinD);
    R(10, 12, 3, 1, K.mouth);
    R(7, 11, 1, 2, K.skinD);
    R(16, 11, 1, 2, K.skinD);
    R(6, 8, 1, 5, K.helmD);
    R(17, 8, 1, 5, K.helmD);
    return;
  }

  if (K.head === 'hardhat') {
    R(8, 1, 8, 2, K.helm);
    R(7, 3, 10, 2, K.helm);
    R(9, 1, 2, 2, K.helmL || K.helm);
    R(13, 2, 3, 1, K.helmD);
    R(4, 5, 16, 2, K.helm);
    R(4, 6, 16, 1, K.helmD);
    R(7, 7, 10, 6, K.skin);
    R(7, 7, 10, 1, K.skinL);
    R(8, 9, 2, 2, K.eye);
    R(14, 9, 2, 2, K.eye);
    R(11, 10, 2, 1, K.skinD);
    R(10, 12, 3, 1, K.mouth);
    R(7, 11, 1, 2, K.skinD);
    R(16, 11, 1, 2, K.skinD);
    R(6, 7, 1, 5, K.helmD);
    R(17, 7, 1, 5, K.helmD);
    return;
  }

  /* ---------- 헬멧 / 캡 / 고글 ---------- */
  if (K.head === 'cap') {
    R(8, 1, 8, 1, K.helm);
    R(7, 2, 10, 3, K.helm);
    R(9, 1, 3, 1, K.helmL);
    R(15, 3, 2, 1, K.helmD);
    R(4, 5, 16, 1, K.helmD);
    R(5, 6, 14, 1, K.helm);
    R(11, 5, 3, 1, K.trimD);
    R(7, 6, 10, 7, K.skin);
    R(7, 6, 10, 1, K.skinL);
    R(7, 12, 10, 1, K.skinD);
    R(9, 8, 2, 2, K.eye);
    R(13, 8, 2, 2, K.eye);
    R(11, 9, 2, 1, K.skinD);
    R(10, 11, 3, 1, K.mouth);
    R(7, 11, 1, 1, K.skinD);
    R(16, 11, 1, 1, K.skinD);
    R(6, 6, 1, 5, K.hair || K.helmD);
    R(17, 6, 1, 5, K.hair || K.helmD);
    return;
  }

  /* 헬멧 (기본) · 고글 */
  R(9, 0, 6, 1, K.helm);
  R(8, 1, 8, 2, K.helm);
  R(7, 3, 10, 2, K.helm);
  R(9, 1, 2, 2, K.helmL);
  R(7, 3, 2, 1, K.helmL);
  R(15, 3, 2, 2, K.helmD);
  R(11, 0, 1, 4, K.trim);
  R(12, 1, 1, 3, K.trimD);
  R(11, 3, 2, 1, K.gold);
  R(5, 4, 14, 2, K.visor);
  R(6, 4, 4, 1, K.visorL);
  R(16, 5, 3, 1, K.visorD);
  R(5, 5, 2, 1, K.visorD);
  R(6, 6, 1, 7, K.helm);
  R(17, 6, 1, 7, K.helm);
  R(6, 6, 1, 1, K.helmD);
  R(17, 6, 1, 1, K.helmD);
  R(6, 12, 1, 1, K.helmD);
  R(17, 12, 1, 1, K.helmD);
  if (K.laurel) {
    R(8, 0, 2, 1, K.gold);
    R(6, 2, 1, 2, K.gold);
    R(14, 0, 2, 1, K.gold);
    R(17, 2, 1, 2, K.gold);
    R(5, 3, 1, 1, K.goldD || K.gold);
    R(18, 3, 1, 1, K.goldD || K.gold);
  }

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
}

/* =========================================================
   측면 (오른쪽)
   ========================================================= */
function paintSide(g, K, f) {
  const R = (x, y, w, h, c) => rect(g, x, y, w, h, c);
  const B = (f === 1 || f === 3) ? -1 : 0;
  const sw = f === 1 ? 1 : (f === 3 ? -1 : 0);
  const stride = f === 1 ? 1 : (f === 3 ? -1 : 0);
  const t = 13 + B;
  const pC = K.pant || K.suit, pD = K.pantD || K.suitD, pL = K.pantL || K.suitL;

  /* ---------- 망토 (뒤로 펄럭) ---------- */
  if (K.cape) {
    R(3, t, 4, 15, K.capeC);
    R(3, t, 1, 13, K.capeL || K.capeC);
    R(1, t + 11, 3, 4, K.capeD);
    R(6, t + 13, 2, 2, K.capeD);
  }

  /* ---------- 다리 ---------- */
  const bTop = 22 + B, bLift = f === 3 ? 1 : 0;
  const bH = 8 - B - bLift;
  R(7 - stride, bTop, 4, bH, pD);
  R(7 - stride, bTop, 3, bH - 2, pC);
  R(8 - stride, bTop, 1, bH - 3, pL);
  R(6 - stride, bTop + bH - 2, 5, 2, K.boot);
  R(6 - stride, bTop + bH - 2, 3, 1, K.bootL || K.boot);
  R(6 - stride, bTop + bH - 1, 5, 1, K.bootD);

  const fTop = 22 + B, fLift = f === 1 ? 1 : 0;
  const fH = 8 - B - fLift;
  R(12 + stride, fTop, 4, fH, pD);
  R(12 + stride, fTop, 3, fH - 2, pC);
  R(13 + stride, fTop, 1, fH - 3, pL);
  R(12 + stride, fTop + fH - 2, 5, 2, K.boot);
  R(12 + stride, fTop + fH - 2, 3, 1, K.bootL || K.boot);
  R(12 + stride, fTop + fH - 1, 5, 1, K.bootD);
  R(14 + stride, fTop + fH - 2, 1, 1, K.gold);

  /* ---------- 몸통 ---------- */
  R(9, t, 5, 1, K.suitD);
  R(10, t, 2, 1, K.trimD);
  R(7, t + 1, 10, 2, K.suit);
  R(8, t + 1, 8, 1, K.suitL);
  R(7, t + 1, 1, 2, K.suitD);
  R(8, t + 3, 9, 5, K.suit);
  R(8, t + 3, 1, 5, K.suitL);
  R(16, t + 3, 1, 5, K.trimD);
  R(8, t + 8, 9, 2, K.belt);
  R(8, t + 8, 9, 1, shade(K.belt, 0.2));
  R(15, t + 8, 2, 2, K.buckle);
  R(9, t + 2, 4, 2, K.suitD);
  R(9, t + 2, 3, 1, K.trimD);
  R(11, t + 3, 2, 1, K.gold);

  if (K.coat) {
    R(6, t + 8, 13, 10, K.suit);
    R(6, t + 8, 1, 10, K.suitL);
    R(18, t + 8, 1, 10, K.suitD);
    R(6, t + 16, 13, 2, K.suitD);
    R(14, t + 8, 1, 9, K.trimD);
    R(13, t + 3, 1, 8, K.trimD);
    if (K.coat === 2) {
      R(6, t + 1, 11, 2, K.suitD);
      R(6, t + 1, 3, 3, K.trim);
      R(15, t + 1, 1, 1, K.trim);
    }
  }
  if (K.apron) {
    R(9, t + 7, 6, 5, K.cloth);
    R(9, t + 7, 6, 1, K.clothL || K.cloth);
    R(9, t + 11, 6, 1, K.clothD || K.cloth);
    R(10, t + 3, 1, 4, K.cloth);
  }
  if (K.overall) {
    R(9, t + 3, 6, 5, K.cloth);
    R(9, t + 3, 6, 1, K.clothL || K.cloth);
    R(10, t + 4, 2, 1, K.clothD || K.cloth);
    R(10, t + 1, 1, 3, K.cloth);
    R(12, t + 4, 2, 2, K.buckle);
  }
  if (K.vest) {
    R(9, t + 3, 7, 5, K.cloth || K.suit);
    R(9, t + 3, 7, 1, K.clothL || K.suit);
    R(10, t + 5, 3, 2, K.clothD || K.suitD);
  }
  if (K.mark === 'BP') {
    R(10, t + 4, 4, 4, K.suitD);
    R(10, t + 4, 1, 4, K.accL || K.acc);
    R(10, t + 4, 2, 1, K.accL || K.acc);
    R(11, t + 5, 1, 1, K.accL || K.acc);
    R(10, t + 6, 2, 1, K.accL || K.acc);
    R(12, t + 4, 1, 4, K.accL || K.acc);
    R(12, t + 4, 2, 1, K.accL || K.acc);
    R(13, t + 5, 1, 1, K.accL || K.acc);
  }
  if (K.mark === 'bolt') {
    R(11, t + 3, 3, 5, K.suitD);
    R(12, t + 3, 1, 2, K.accL);
    R(11, t + 4, 2, 1, K.accL);
    R(11, t + 5, 1, 2, K.accL);
    R(10, t + 6, 2, 1, K.accL);
  }
  if (K.mark === 'stripe') {
    R(9, t + 3, 2, 5, K.trim);
    R(9, t + 3, 1, 5, K.trimL);
    R(14, t + 6, 2, 2, K.gold);
  }
  if (K.laurel) {
    R(8, t + 2, 2, 1, K.gold);
    R(14, t + 2, 3, 1, K.gold);
    R(11, t + 5, 2, 1, K.gold);
  }

  /* ---------- 가까운 쪽 팔 ---------- */
  const armC = K.vest ? (K.cloth || K.suit) : K.suit;
  const armD = K.vest ? (K.clothD || K.suitD) : K.suitD;
  const armL = K.vest ? (K.clothL || K.suitL) : K.suitL;
  R(10 + sw, t + 2, 4, 8, armD);
  R(10 + sw, t + 2, 3, 7, armC);
  R(10 + sw, t + 2, 1, 7, armL);
  R(10 + sw, t + 2, 4, 1, armL);
  R(10 + sw, t + 3, 4, 1, armD);
  R(10 + sw, t + 6, 4, 1, armD);
  R(10 + sw, t + 8, 4, 2, K.glove);
  R(10 + sw, t + 9, 4, 1, K.bootD);
  if (K.hold === 'clip') {
    R(13, t + 6, 5, 6, '#e8e2cc');
    R(13, t + 6, 5, 1, '#a8a290');
    R(14, t + 4, 3, 2, '#6f7480');
    R(14, t + 9, 3, 1, '#7f8a9a');
  }
  if (K.hold === 'wrench') {
    R(13, t + 7, 2, 5, '#b8bec8');
    R(12, t + 6, 4, 1, '#9aa2ae');
  }

  /* ---------- 머리 ---------- */
  const helm = K.helm, helmD = K.helmD, helmL = K.helmL;

  if (K.head === 'hair' || K.head === 'spiky' || K.head === 'glasses' || K.head === 'shades') {
    if (K.head === 'spiky') {
      R(9, 0, 6, 1, K.hair);
      R(8, 1, 8, 1, K.hair);
      R(7, 2, 9, 2, K.hair);
      R(7, 3, 3, 2, K.hairD);
      R(8, 1, 3, 1, shade(K.hair, 0.18));
      R(14, 0, 1, 1, K.hairD);
      R(17, 1, 1, 2, K.hair);
      R(15, 3, 2, 2, K.hairD);
    } else {
      R(9, 0, 6, 1, K.hair);
      R(8, 1, 8, 1, K.hair);
      R(7, 2, 9, 1, K.hair);
      R(7, 3, 10, 3, K.hair);
      R(7, 3, 3, 3, K.hairD);
      R(8, 1, 3, 1, K.hairD);
      R(15, 3, 2, 2, K.hairD);
      R(10, 0, 2, 1, K.hairD);
    }
    R(13, 5, 5, 1, K.hair);
    R(16, 6, 1, 1, K.hair);
    R(7, 6, 4, 4, K.hair);
    R(7, 6, 1, 4, K.hairD);
    R(10, 6, 1, 3, K.hairD);
    if (K.band) { R(11, 5, 6, 1, K.band); R(16, 5, 1, 1, shade(K.band, -0.3)); }
    R(11, 6, 6, 7, K.skin);
    R(11, 6, 6, 1, K.skinL);
    R(11, 12, 7, 1, K.skinD);
    R(17, 7, 1, 5, K.skin);
    R(18, 9, 1, 2, K.skin);
    R(18, 9, 1, 1, K.skinL);
    R(17, 10, 1, 1, K.skinD);
    R(14, 8, 2, 2, K.eye);
    R(14, 8, 1, 1, '#6a7a96');
    R(14, 7, 2, 1, K.hairD);
    R(12, 9, 1, 3, K.skinD);
    R(15, 11, 2, 1, K.mouth);
    R(11, 6, 1, 3, K.hairD);
    if (K.head === 'glasses') {
      R(12, 7, 7, 2, '#3a4050');
      R(13, 7, 4, 2, '#6a7280');
      R(14, 7, 1, 1, '#cfe4f2');
      R(18, 7, 1, 1, '#3a4050');
    }
    if (K.head === 'shades') {
      R(11, 7, 8, 3, '#191a22');
      R(12, 8, 4, 1, '#3a4054');
      R(16, 8, 2, 1, '#7a8aa8');
    }
    if (K.smile) { R(15, 11, 2, 1, K.mouth); R(17, 10, 1, 1, K.mouth); }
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

  if (K.head === 'hat') {
    R(9, 0, 6, 1, K.helm);
    R(8, 1, 8, 2, K.helm);
    R(7, 3, 10, 2, K.helm);
    R(8, 2, 3, 2, K.helmL || K.helm);
    R(4, 5, 17, 2, K.helm);
    R(4, 6, 17, 1, K.helmD);
    R(11, 7, 7, 5, K.skin);
    R(11, 7, 7, 1, K.skinD);
    R(17, 8, 1, 4, K.skin);
    R(18, 10, 1, 2, K.skin);
    R(14, 9, 2, 2, K.eye);
    R(16, 11, 2, 1, K.mouth);
    R(11, 7, 1, 5, K.helmD);
    return;
  }

  if (K.head === 'hardhat') {
    R(8, 1, 8, 2, K.helm);
    R(7, 3, 10, 2, K.helm);
    R(9, 1, 2, 2, K.helmL);
    R(5, 5, 17, 2, K.helm);
    R(5, 6, 17, 1, K.helmD);
    R(11, 7, 7, 5, K.skin);
    R(11, 7, 7, 1, K.skinL);
    R(17, 8, 1, 4, K.skin);
    R(18, 10, 1, 2, K.skin);
    R(14, 9, 2, 2, K.eye);
    R(16, 11, 2, 1, K.mouth);
    R(11, 7, 1, 5, K.helmD);
    return;
  }

  if (K.head === 'cap') {
    R(8, 1, 8, 1, K.helm);
    R(7, 2, 10, 3, K.helm);
    R(9, 1, 3, 1, K.helmL);
    R(7, 5, 12, 1, K.helmD);
    R(7, 6, 6, 6, K.helm);
    R(7, 6, 1, 5, K.helmL);
    R(13, 6, 5, 7, K.skin);
    R(13, 6, 5, 1, K.skinL);
    R(17, 7, 1, 4, K.skin);
    R(18, 9, 1, 2, K.skin);
    R(15, 8, 2, 2, K.eye);
    R(16, 11, 2, 1, K.mouth);
    R(13, 6, 1, 4, K.helmD);
    return;
  }

  /* 헬멧 · 고글 */
  R(9, 0, 6, 1, K.helm);
  R(8, 1, 7, 1, K.helm);
  R(7, 2, 9, 2, K.helm);
  R(9, 1, 2, 1, K.helmL);
  R(7, 2, 2, 1, K.helmL);
  R(15, 3, 1, 1, K.helmD);
  R(6, 4, 6, 7, K.helm);
  R(6, 4, 1, 6, K.helmL);
  R(6, 10, 6, 1, K.helmD);
  R(8, 5, 3, 4, K.helmD);
  R(11, 4, 8, 2, K.visor);
  R(12, 4, 4, 1, K.visorL);
  R(17, 5, 2, 1, K.visorD);
  R(11, 5, 2, 1, K.visorD);
  R(11, 6, 6, 7, K.skin);
  R(11, 6, 6, 1, K.skinL);
  R(17, 7, 1, 5, K.skin);
  R(18, 9, 1, 2, K.skin);
  R(18, 9, 1, 1, K.skinL);
  R(14, 8, 2, 2, K.eye);
  R(14, 8, 1, 1, '#6a7a96');
  R(12, 9, 1, 3, K.skinD);
  R(15, 11, 2, 1, K.mouth);
  R(11, 6, 1, 4, K.helmD);
  R(11, 0, 1, 4, K.trim);
  R(12, 1, 1, 2, K.trimD);
  R(11, 3, 2, 1, K.gold);
  if (K.laurel) {
    R(9, 0, 2, 1, K.gold);
    R(6, 2, 1, 2, K.gold);
    R(8, 3, 1, 1, K.goldD || K.gold);
  }
  if (K.head === 'goggle') {
    R(10, 6, 8, 3, K.helmD);
    R(11, 6, 7, 2, K.visor);
    R(11, 6, 3, 1, K.visorL);
    R(15, 7, 3, 1, K.visorD);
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
  ctx.save();
  ctx.translate(px + PW / 2, py + PH - 1);
  ctx.scale(1, 0.34);
  const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, 11);
  gr.addColorStop(0, 'rgba(14,22,12,0.35)');
  gr.addColorStop(1, 'rgba(14,22,12,0)');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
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


/* =========================================================
   대화 초상화 (32×32 픽셀 · 표정 variant)
   ========================================================= */
const PORTRAIT_NAME = {
  '차박사': 'prof', '전설 마스터 차박사': 'prof', '???': null,
  '라이벌 준': 'rival',
  '블랙피스톤 조무래기': 'grunt', '블랙피스톤 간부 스파크': 'execSpark',
  '간부 스파크': 'execSpark', '간부 불도저': 'execDoze',
  '두목 피스톤': 'boss', '블랙피스톤 두목 피스톤': 'boss',
  '국도 관장 광수': 'leaderRoute', '서킷 관장 태훈': 'leaderCircuit',
  '험로 관장 민수': 'leaderOffroad', '챔피언 차신': 'champ',
  '정비소': 'mechanic', '정비소 직원': 'mechanic', '정비 크루': 'mechanic',
  '차키 상점': 'clerk', '주인': 'clerk', '아나운서': 'clerk',
  '소년': 'kid', '소녀': 'kid', '랠리 소년': 'kid',
  '항구 관장 해랑': 'leaderCoast',
  '모나코 챔피언 샤를': 'gpMonaco', '뉘르부르크 챔피언 한스': 'gpNurburg',
  '도쿄 챔피언 렌': 'gpTokyo', '라스베이거스 챔피언 잭': 'gpVegas',
  '세계 챔피언 슈마허': 'worldChamp', '월드 투어 데스크': 'clerk',
  '마을 주민': 'villager', '노인': 'villager', '등산객': 'villager',
  '관중': 'villager', '캠핑객': 'villager',
  '주민': 'villager2', '길 안내원': 'villager2',
  '라이벌': 'rival', '피스톤': 'boss',
};

function portraitKindFor(name) {
  if (!name) return null;
  const key = String(name).trim();
  if (Object.prototype.hasOwnProperty.call(PORTRAIT_NAME, key)) return PORTRAIT_NAME[key];
  return null;
}

const portraitCache = new Map();

function portraitSprite(kind, expr) {
  const ex = expr || 'normal';
  const key = kind + '|' + ex;
  let hit = portraitCache.get(key);
  if (hit) return hit;
  const K = RACER[kind] || RACER.villager;
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  paintPortrait(g, K, kind, ex);
  portraitCache.set(key, c);
  return c;
}

function drawPortrait(kind, expr, x, y, scale) {
  if (!kind) return;
  const s = scale || 1;
  const c = portraitSprite(kind, expr);
  const prev = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, Math.round(x), Math.round(y), 32 * s, 32 * s);
  ctx.imageSmoothingEnabled = prev;
}

function paintPortrait(g, K, kind, expr) {
  const R = (x, y, w, h, c) => rect(g, x, y, w, h, c);
  const skin = K.skin, skinD = K.skinD, skinL = K.skinL;
  const suit = K.suit, suitD = K.suitD, suitL = K.suitL;
  const gold = K.gold, trim = K.trim, trimD = K.trimD || shade(K.trim || '#cccccc', -0.3), trimL = K.trimL || '#ffffff';

  /* ---------- 망토(두목) ---------- */
  if (K.cape) {
    R(1, 20, 30, 12, K.capeC);
    R(2, 20, 28, 2, K.capeL || K.capeC);
    R(7, 24, 1, 8, K.capeD); R(16, 24, 1, 8, K.capeD); R(25, 24, 1, 8, K.capeD);
    R(2, 30, 28, 2, K.capeD);
  }

  /* ---------- 어깨 · 몸통 ---------- */
  R(7, 22, 18, 10, suit);
  R(4, 25, 24, 7, suit);
  R(4, 25, 2, 7, suitL);
  R(26, 25, 2, 7, suitD);
  R(7, 22, 18, 1, suitL);
  R(4, 31, 24, 1, shade(suit, -0.5));
  /* 목 */
  R(14, 18, 5, 5, skinD);
  R(15, 19, 3, 3, skin);

  /* ---------- 복장별 가슴 디테일 ---------- */
  if (kind === 'player') {
    R(12, 23, 8, 9, suit);
    R(15, 22, 3, 1, trim);
    R(14, 24, 1, 8, trim); R(17, 24, 1, 8, trimD);
    R(18, 25, 4, 3, trimD); R(19, 26, 2, 1, gold);
    R(10, 24, 3, 1, trim); R(19, 24, 3, 1, trim);
  } else if (kind === 'rival') {
    R(12, 23, 8, 10, '#0f1830');
    R(11, 23, 2, 9, trim); R(19, 23, 2, 9, trim);
    R(13, 24, 6, 7, '#1b2748');
    R(10, 22, 4, 1, trimL); R(18, 22, 4, 1, trimL);
  } else if (kind === 'prof') {
    R(11, 22, 2, 10, '#ffffff'); R(19, 22, 2, 10, '#e2e6ee');
    R(13, 23, 6, 9, '#2f6fb8');
    R(15, 23, 2, 9, '#5f97d0');
    R(9, 24, 3, 8, '#ffffff'); R(20, 24, 3, 8, '#dfe4ec');
    R(15, 26, 2, 2, '#b8d8f0');
    /* 클립보드 */
    R(24, 25, 6, 7, '#dcd6c4'); R(24, 25, 6, 1, '#a8a290');
    R(25, 27, 4, 1, '#7f8a9a'); R(25, 29, 3, 1, '#7f8a9a');
  } else if (kind === 'grunt') {
    R(13, 23, 6, 9, '#1c1d24');
    R(11, 22, 2, 9, '#2e3038'); R(19, 22, 2, 9, '#2e3038');
    R(7, 24, 9, 6, '#e0243a');
    const GB = ['110', '101', '110', '101', '110'];
    const GP = ['110', '101', '110', '100', '100'];
    GB.forEach((row, yy) => { for (let i = 0; i < 3; i++) if (row[i] === '1') R(8 + i, 25 + yy, 1, 1, '#1a1014'); });
    GP.forEach((row, yy) => { for (let i = 0; i < 3; i++) if (row[i] === '1') R(12 + i, 25 + yy, 1, 1, '#1a1014'); });
    R(21, 27, 5, 1, '#e0243a');
  } else if (kind === 'execSpark') {
    R(12, 22, 8, 10, '#26272e');
    R(10, 23, 2, 9, '#26272e'); R(20, 23, 2, 9, '#26272e');
    R(15, 24, 2, 4, '#fff6b8');
    R(14, 25, 2, 1, '#ffe14a'); R(14, 27, 1, 2, '#ffe14a'); R(16, 28, 2, 1, '#ffe14a');
    R(9, 22, 4, 1, '#26272e'); R(19, 22, 4, 1, '#26272e');
  } else if (kind === 'execDoze') {
    R(12, 22, 8, 10, suitD);
    R(6, 25, 6, 1, '#ffd45e'); R(6, 27, 5, 1, '#ffd45e');
    R(20, 25, 6, 1, '#ffd45e'); R(21, 27, 5, 1, '#ffd45e');
    R(15, 23, 2, 8, '#2c2e37');
  } else if (kind === 'boss') {
    R(11, 22, 2, 10, '#0b0c11'); R(19, 22, 2, 10, '#0b0c11');
    R(13, 22, 6, 10, trim);
    R(14, 23, 4, 8, '#6e0f18');
    R(9, 22, 3, 1, trim); R(20, 22, 3, 1, trim);
    R(15, 24, 2, 5, '#c8b478');
    R(15, 24, 2, 1, '#e8d8a8');
    R(8, 28, 5, 4, '#0b0c11'); R(19, 28, 5, 4, '#0b0c11');
  } else if (kind === 'leaderRoute') {
    R(12, 22, 8, 10, suit);
    R(14, 23, 4, 9, suitD);
    R(15, 22, 2, 1, gold);
    R(15, 24, 1, 8, gold);
    R(9, 24, 3, 1, gold); R(20, 24, 3, 1, gold);
  } else if (kind === 'leaderCircuit') {
    R(12, 22, 8, 10, suit);
    R(13, 22, 6, 2, '#fbf7ea');
    R(15, 23, 2, 9, '#c9b47c');
    R(15, 24, 1, 8, '#8a6a1a');
    R(9, 25, 3, 1, '#fbf7ea'); R(20, 25, 3, 1, '#fbf7ea');
  } else if (kind === 'leaderOffroad') {
    R(11, 23, 4, 9, K.cloth || suit);
    R(17, 23, 4, 9, K.clothD || suitD);
    R(9, 24, 3, 6, suit); R(20, 24, 3, 6, suit);
    R(15, 23, 2, 9, '#8a5a2a');
    R(10, 27, 3, 2, '#8a5a2a'); R(19, 27, 3, 2, '#8a5a2a');
  } else if (kind === 'champ') {
    R(12, 22, 8, 10, suit);
    R(11, 22, 2, 10, gold); R(19, 22, 2, 10, gold);
    R(13, 23, 6, 8, '#101117');
    R(15, 23, 2, 8, gold);
    R(15, 26, 2, 1, '#fff2b8');
    R(9, 24, 2, 2, gold); R(21, 24, 2, 2, gold);
  } else if (kind === 'mechanic') {
    R(12, 22, 8, 10, '#e8e2cc');
    R(11, 22, 2, 10, suit); R(19, 22, 2, 10, suit);
    R(14, 23, 1, 8, suitD); R(17, 23, 1, 8, suitD);
    R(15, 25, 2, 2, '#8a9098');
  } else if (kind === 'clerk') {
    R(9, 23, 14, 9, K.cloth || '#f0e6cc');
    R(9, 23, 14, 1, K.clothL || '#fffaf0');
    R(16, 26, 2, 4, K.clothD || '#c4bda2');
    R(7, 24, 2, 8, suit); R(23, 24, 2, 8, suitD);
    R(13, 22, 6, 1, '#ffffff');
  } else if (kind === 'kid') {
    R(11, 22, 10, 10, suit);
    R(11, 22, 10, 1, suitL);
    R(14, 24, 4, 3, trim);
  } else {
    R(12, 22, 8, 10, suit);
    R(15, 22, 2, 1, trim);
    R(15, 24, 1, 8, trimD);
    R(9, 24, 3, 1, trimD); R(20, 24, 3, 1, trimD);
  }

  /* ---------- 얼굴 바탕 ---------- */
  R(13, 4, 7, 1, skin);
  R(11, 5, 11, 1, skin);
  R(10, 6, 13, 1, skin);
  R(9, 7, 15, 10, skin);
  R(10, 17, 13, 1, skin);
  R(11, 18, 11, 1, skin);
  R(13, 19, 7, 1, skinD);
  R(9, 7, 1, 10, skinD);
  R(22, 7, 2, 10, skinD);
  R(10, 16, 13, 1, skinD);
  R(9, 12, 1, 3, skin); R(23, 12, 1, 3, skin);
  R(9, 12, 1, 1, skinD); R(23, 12, 1, 1, skinD);
  R(12, 6, 5, 1, skinL);

  /* ---------- 이목구비 ---------- */
  const eyeC = K.eye || '#1c1a24';
  const browC = K.hairD || '#2a2018';
  const mouthC = K.mouth || '#a2503a';
  const ex = expr || 'normal';

  /* 눈썹 */
  if (ex === 'tense') {
    R(11, 9, 3, 1, browC); R(12, 10, 2, 1, browC);
    R(19, 9, 3, 1, browC); R(18, 10, 2, 1, browC);
  } else if (ex === 'shock') {
    R(11, 8, 4, 1, browC); R(18, 8, 4, 1, browC);
  } else if (ex === 'win') {
    R(11, 9, 4, 1, browC); R(18, 9, 4, 1, browC);
    R(12, 8, 2, 1, browC); R(19, 8, 2, 1, browC);
  } else {
    R(11, 10, 4, 1, browC); R(18, 10, 4, 1, browC);
  }
  /* 눈 */
  if (ex === 'win') {
    R(12, 12, 4, 1, eyeC); R(12, 11, 1, 1, eyeC); R(15, 11, 1, 1, eyeC);
    R(18, 12, 4, 1, eyeC); R(18, 11, 1, 1, eyeC); R(21, 11, 1, 1, eyeC);
    R(11, 14, 3, 1, '#e88a80'); R(19, 14, 3, 1, '#e88a80');
  } else if (ex === 'shock') {
    R(12, 11, 4, 4, '#ffffff'); R(12, 11, 4, 1, eyeC);
    R(13, 12, 2, 2, eyeC); R(13, 12, 1, 1, '#ffffff');
    R(18, 11, 4, 4, '#ffffff'); R(18, 11, 4, 1, eyeC);
    R(19, 12, 2, 2, eyeC); R(19, 12, 1, 1, '#ffffff');
  } else {
    R(12, 11, 3, 3, eyeC);
    R(19, 11, 3, 3, eyeC);
    R(12, 11, 1, 1, '#e8f2ff'); R(19, 11, 1, 1, '#e8f2ff');
    R(12, 13, 3, 1, skinD); R(19, 13, 3, 1, skinD);
  }
  /* 코 · 입 */
  R(16, 13, 1, 3, skinD);
  R(16, 15, 2, 1, skinD);
  if (ex === 'tense') {
    R(14, 17, 5, 1, mouthC);
    R(13, 16, 1, 1, skinD); R(19, 16, 1, 1, skinD);
    /* 땀방울 */
    R(24, 9, 1, 3, '#9fd0f2'); R(24, 12, 1, 1, '#6fb0e0');
  } else if (ex === 'win') {
    R(14, 17, 2, 1, mouthC); R(18, 17, 2, 1, mouthC); R(16, 18, 2, 1, mouthC);
    R(15, 16, 1, 1, mouthC); R(18, 16, 1, 1, mouthC);
  } else if (ex === 'shock') {
    R(15, 16, 4, 3, '#5a2028'); R(16, 18, 2, 1, mouthC);
  } else if (K.smile) {
    R(14, 17, 4, 1, mouthC); R(13, 16, 1, 1, mouthC); R(18, 16, 1, 1, mouthC);
  } else {
    R(14, 17, 4, 1, mouthC);
  }

  /* ---------- 머리카락 ---------- */
  const hairHead = (K.head === 'hair' || K.head === 'spiky' || K.head === 'glasses' || K.head === 'shades');
  if (hairHead) {
    if (K.head === 'spiky') {
      R(11, 1, 10, 2, K.hair);
      R(9, 3, 14, 2, K.hair);
      R(8, 5, 16, 2, K.hair);
      R(7, 5, 2, 5, K.hair);
      R(24, 5, 2, 5, K.hairD);
      R(9, 2, 3, 1, K.hairD);
      R(14, 0, 2, 1, K.hair);
      R(18, 1, 2, 1, K.hairD);
      R(21, 2, 2, 1, K.hair);
      R(10, 2, 2, 1, shade(K.hair, 0.25));
      R(8, 7, 3, 2, K.hair);
      R(7, 8, 1, 4, K.hairD);
      R(22, 8, 2, 4, K.hairD);
      R(12, 4, 2, 2, shade(K.hair, 0.2));
    } else {
      R(12, 2, 8, 1, K.hair);
      R(10, 3, 12, 2, K.hair);
      R(9, 4, 15, 3, K.hair);
      R(8, 6, 2, 5, K.hair);
      R(23, 6, 2, 5, K.hairD);
      R(11, 3, 3, 1, shade(K.hair, 0.2));
      R(16, 3, 3, 1, K.hairD);
      R(9, 7, 3, 2, K.hair);
      R(21, 7, 3, 2, K.hairD);
      R(8, 10, 1, 3, K.hairD);
      R(23, 10, 1, 3, K.hairD);
      R(12, 5, 2, 2, shade(K.hair, 0.14));
    }
    if (K.band) {
      R(8, 7, 16, 1, K.band);
      R(8, 7, 6, 1, shade(K.band, 0.3));
    }
    /* 앞머리 */
    R(10, 8, 4, 1, K.hairD);
    R(19, 8, 3, 1, K.hairD);
    R(11, 9, 2, 1, K.hair);
    R(20, 9, 2, 1, K.hairD);

    if (K.head === 'glasses') {
      R(10, 10, 6, 1, '#3a4050');
      R(10, 11, 1, 4, '#3a4050');
      R(15, 11, 1, 4, '#3a4050');
      R(16, 11, 3, 1, '#3a4050');
      R(18, 11, 1, 4, '#3a4050');
      R(21, 11, 1, 4, '#3a4050');
      R(11, 11, 4, 3, '#7f95ad');
      R(19, 11, 2, 3, '#7f95ad');
      R(11, 11, 2, 1, '#d8ecff');
      R(19, 11, 1, 1, '#d8ecff');
      R(9, 11, 1, 2, '#3a4050');
      R(22, 11, 1, 2, '#3a4050');
    }
    if (K.head === 'shades') {
      R(9, 10, 15, 4, '#14151b');
      R(10, 11, 5, 2, '#39405a');
      R(18, 11, 4, 2, '#39405a');
      R(11, 11, 2, 1, '#7f90b0');
      R(19, 11, 1, 1, '#7f90b0');
      R(16, 11, 2, 1, '#14151b');
      R(9, 12, 1, 2, '#14151b'); R(23, 12, 1, 2, '#14151b');
    }
  }

  /* ---------- 헬멧 · 캡 · 모자 · 고글 ---------- */
  if (K.head === 'helmet') {
    R(11, 1, 10, 1, K.helm);
    R(9, 2, 14, 3, K.helm);
    R(8, 5, 16, 2, K.helm);
    R(9, 2, 3, 3, K.helmL);
    R(19, 3, 4, 3, K.helmD);
    R(15, 1, 2, 6, trim);
    R(16, 2, 1, 4, K.trimD || trim);
    R(7, 6, 3, 6, K.helm);
    R(23, 6, 3, 6, K.helmD);
    R(8, 7, 16, 4, K.visor);
    R(9, 8, 5, 1, K.visorL);
    R(18, 10, 5, 1, K.visorD);
    R(8, 7, 16, 1, K.helmD);
    R(9, 11, 14, 2, K.helmD);
    R(11, 11, 10, 1, K.helm);
    R(6, 9, 2, 1, K.helm);
    R(24, 9, 2, 1, K.helmD);
    R(13, 13, 7, 1, skinL);
    if (K.laurel) {
      R(7, 2, 2, 1, gold); R(6, 3, 1, 3, gold);
      R(23, 2, 2, 1, gold); R(25, 3, 1, 3, gold);
      R(5, 5, 1, 2, K.goldD || gold); R(26, 5, 1, 2, K.goldD || gold);
      R(12, 1, 1, 1, gold); R(20, 1, 1, 1, gold);
    }
  } else if (K.head === 'cap') {
    R(12, 1, 8, 1, K.helm);
    R(9, 2, 14, 3, K.helm);
    R(8, 5, 16, 2, K.helm);
    R(10, 2, 4, 2, K.helmL);
    R(19, 3, 3, 2, K.helmD);
    R(9, 7, 16, 1, K.helmD);
    R(5, 8, 23, 2, K.hhelm || K.helmD);
    R(6, 8, 21, 1, K.helm);
    R(15, 8, 3, 1, trim);
    R(8, 8, 1, 6, K.hairD || K.helmD);
    R(23, 8, 1, 6, K.hairD || K.helmD);
    R(10, 8, 3, 1, K.hairD || K.helmD);
  } else if (K.head === 'hardhat') {
    R(11, 0, 10, 1, K.helm);
    R(9, 1, 14, 4, K.helm);
    R(10, 1, 4, 2, K.helmL);
    R(19, 2, 3, 2, K.helmD);
    R(15, 1, 2, 4, K.helmL || K.helm);
    R(4, 5, 24, 2, K.helm);
    R(4, 6, 24, 1, K.helmD);
    R(9, 7, 1, 6, K.helmD); R(22, 7, 1, 6, K.helmD);
  } else if (K.head === 'hat') {
    R(11, 0, 10, 1, K.helm);
    R(9, 1, 14, 5, K.helm);
    R(10, 1, 4, 2, K.helmL);
    R(19, 2, 3, 2, K.helmD);
    R(9, 5, 14, 1, K.trimD);
    R(3, 6, 26, 2, K.helm);
    R(3, 7, 26, 1, K.helmD);
    R(11, 8, 1, 5, K.helmD); R(20, 8, 1, 5, K.helmD);
  } else if (K.head === 'goggle') {
    R(12, 2, 8, 1, K.helmD);
    R(9, 3, 14, 3, K.helm);
    R(8, 6, 16, 1, K.helmD);
    R(8, 7, 16, 1, K.helm);
    R(9, 9, 6, 5, K.helmD); R(17, 9, 6, 5, K.helmD);
    R(10, 10, 4, 3, K.visor); R(18, 10, 4, 3, K.visor);
    R(10, 10, 2, 1, K.visorL); R(18, 10, 1, 1, K.visorL);
    R(15, 10, 2, 1, K.helmD);
    R(7, 9, 1, 4, K.helmD); R(24, 9, 1, 4, K.helmD);
    R(10, 14, 12, 1, K.helmD);
  }
}

/* ---------------- 화면 전환 ---------------- */
function flash(color, dur) { G.flash = { color: color || '#ffffff', t: 0, dur: dur || 0.3 }; }
function shakeScreen(dur, mag) { G.shake = { t: 0, dur: dur || 0.3, mag: mag || 3 }; }

function drawDialog() {
  if (!G.dialog) return;
  const d = G.dialog;
  const hasP = !!d.portrait;
  const choosing = !!(d.choice && d.done);
  const w = 232, h = choosing ? 84 : 60;
  const x = 4, y = SCREEN_H - 4 - h;
  panel(x, y, w, h);

  /* 초상화 프레임 */
  if (hasP) {
    panel(x + 4, y + 5, 40, 40, { fill: '#f7f2e2', line: '#3b3746' });
    drawPortrait(d.portrait, d.expr || 'normal', x + 8, y + 9, 1);
  }
  const tx = hasP ? x + 50 : x + 10;
  const lines = d.pages[d.page] || [];
  const top = y + (choosing ? 7 : 8);
  lines.slice(0, Math.floor(d.reveal)).forEach((ln, i) => {
    txt(ln, tx, top + i * (choosing ? 13 : 15), C.ink, 'left', choosing ? 10 : 11);
  });

  if (choosing) {
    const ox = hasP ? x + 50 : x + 12;
    const ow = w - (ox - x) - 8;
    ctx.fillStyle = '#c9c2ae';
    ctx.fillRect(x + 8, y + 37, w - 16, 1);
    const oy = y + 42;
    d.choice.options.forEach((o, i) => {
      const yy = oy + i * 13;
      const sel = d.choice.cursor === i;
      if (sel) {
        ctx.fillStyle = '#e8e0c8';
        ctx.fillRect(ox - 5, yy - 2, ow, 12);
        ctx.fillStyle = '#c8433a';
        ctx.fillRect(ox - 5, yy - 2, 2, 12);
      }
      txt((sel ? '▶ ' : '   ') + o.label, ox - 2, yy - 1, sel ? '#20202a' : '#575062', 'left', 9);
    });
  } else if (d.done) {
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
