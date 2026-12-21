/* =========================================================
   POCKET CAR — field.js
   타일맵(20px) · 이동 · 카메라 · 대화 · 조우
   ========================================================= */

const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const MOVE_DUR = 0.15;           /* 한 칸 이동 시간(초) */
const SOLID_TILES = '#boSLfhpTw';

/* ---------------- 입력 상태: 지금 눌려 있는 방향 ---------------- */
const Input = {
  held: [],
  set(dir, on) {
    const i = this.held.indexOf(dir);
    if (on) { if (i < 0) this.held.push(dir); }
    else if (i >= 0) this.held.splice(i, 1);
  },
  clear() { this.held.length = 0; },
  dir() { return this.held.length ? this.held[this.held.length - 1] : null; },
};

const mapCache = {};

function mapOf(id) { return MAPS[id || G.mapId]; }

function tileAt(map, x, y) {
  if (!map || y < 0 || y >= map.grid.length) return '#';
  const row = map.grid[y];
  if (x < 0 || x >= row.length) return '#';
  return row[x];
}

function npcVisible(n) {
  if (n.hideIf && G.story[n.hideIf]) return false;
  if (n.showIf && !G.story[n.showIf]) return false;
  return true;
}
function npcAt(map, x, y) {
  return (map.npcs || []).find(n => n.x === x && n.y === y && npcVisible(n));
}
function walkable(x, y) {
  const map = mapOf();
  const t = tileAt(map, x, y);
  if (SOLID_TILES.includes(t)) return false;
  if (npcAt(map, x, y)) return false;
  /* 배경 소품 중 큰 구조물 · 전설의 카 심볼은 통행을 막는다 */
  if (typeof decoSolidAt === 'function' && decoSolidAt(map, x, y)) return false;
  if (typeof legendSpotAt === 'function' && legendSpotAt(map, x, y)) return false;
  return true;
}

/* ---------------- 타일 그리기 (20px) ---------------- */
/* 지면·도로·건물·자연물 타일은 tiles.js 의 drawTile() 이 그린다 */
const T = 20;

function getMapCanvas(mapId) {
  if (mapCache[mapId]) return mapCache[mapId];
  const map = MAPS[mapId];
  const c = document.createElement('canvas');
  c.width = map.grid[0].length * T;
  c.height = map.grid.length * T;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  map.grid.forEach((row, ty) => {
    for (let tx = 0; tx < row.length; tx++) {
      drawTile(g, row[tx], tx * T, ty * T, map.kind, tx, ty, map.grid);
      scatterGround(g, map.grid, tx, ty, row[tx]);
    }
  });
  /* 수관은 지면을 모두 깐 뒤 한 번 더 그려 서로 겹치게 한다 */
  drawTreeCanopies(g, map.grid);
  overlayNoise(g, c.width, c.height);
  mapCache[mapId] = c;
  return c;
}

/* ---------------- 카메라 ---------------- */
function playerPixel() {
  const p = G.player;
  let x = p.x * T, y = p.y * T;
  if (p.moving) {
    const k = Math.min(1, p.moving.t);   /* 등속 — 칸 경계에서도 속도가 일정하다 */
    x = lerp(p.moving.fx * T, p.moving.tx * T, k);
    y = lerp(p.moving.fy * T, p.moving.ty * T, k);
  }
  return { x, y };
}

function camTarget() {
  const map = mapOf();
  const mw = map.grid[0].length * T;
  const mh = map.grid.length * T;
  const pp = playerPixel();
  let x = pp.x + T / 2 - SCREEN_W / 2;
  let y = pp.y + T / 2 - SCREEN_H / 2;
  if (mw <= SCREEN_W) x = (mw - SCREEN_W) / 2; else x = clamp(x, 0, mw - SCREEN_W);
  if (mh <= SCREEN_H) y = (mh - SCREEN_H) / 2; else y = clamp(y, 0, mh - SCREEN_H);
  return { x, y };
}
function snapCamera() { G.cam = camTarget(); }

/* ---------------- 월드 그리기 ---------------- */
const dust = [];

/* 맵 분위기 — 색 틴트 · 비네트 · 떠다니는 입자 */
const AMBIENCE = {
  town:     { tint: 'rgba(255,238,196,0.05)', vign: 0.10, part: 'leaf' },
  route:    { tint: 'rgba(176,226,168,0.06)', vign: 0.13, part: 'leaf' },
  circuit:  { tint: 'rgba(168,196,224,0.07)', vign: 0.14, part: 'dust' },
  offroad:  { tint: 'rgba(244,194,124,0.055)', vign: 0.12, part: 'dust' },
  champion: { tint: 'rgba(96,66,136,0.22)', vign: 0.32, part: 'mote', dusk: true },
};

const vignCache = {};
function vignetteOverlay(a) {
  const key = Math.round(a * 20);
  if (vignCache[key]) return vignCache[key];
  const c = document.createElement('canvas');
  c.width = SCREEN_W; c.height = SCREEN_H;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(SCREEN_W / 2, SCREEN_H * 0.5, SCREEN_H * 0.3, SCREEN_W / 2, SCREEN_H * 0.5, SCREEN_W * 0.72);
  gr.addColorStop(0, 'rgba(8,10,14,0)');
  gr.addColorStop(1, 'rgba(8,10,14,' + a + ')');
  g.fillStyle = gr;
  g.fillRect(0, 0, SCREEN_W, SCREEN_H);
  vignCache[key] = c;
  return c;
}

function drawAmbientParticles(kind) {
  const amb = AMBIENCE[kind] || AMBIENCE.town;
  const t = G.t;
  if (amb.part === 'leaf') {
    for (let i = 0; i < 9; i++) {
      const x = ((i * 53 + t * (9 + (i % 4) * 4)) % (SCREEN_W + 30)) - 15;
      const y = ((i * 37 + Math.sin(t * 0.9 + i) * 12 + t * 2) % (SCREEN_H + 20)) - 10;
      const a = 0.20 + 0.16 * Math.sin(t * 2 + i);
      ctx.fillStyle = i % 3 ? 'rgba(150,214,120,' + a.toFixed(2) + ')' : 'rgba(230,240,168,' + a.toFixed(2) + ')';
      ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
    }
  } else if (amb.part === 'dust') {
    for (let i = 0; i < 11; i++) {
      const x = ((i * 71 + t * (12 + i)) % (SCREEN_W + 20)) - 10;
      const y = 36 + ((i * 29 + Math.sin(t * 0.7 + i) * 14) % (SCREEN_H - 36));
      const a = 0.08 + 0.07 * Math.sin(t * 1.6 + i);
      ctx.fillStyle = 'rgba(240,218,172,' + a.toFixed(2) + ')';
      ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
    }
  } else {
    for (let i = 0; i < 15; i++) {
      const x = ((i * 43 + Math.sin(t * 0.6 + i) * 22 + 120) % SCREEN_W);
      const y = ((i * 31 + t * (3 + i % 3)) % SCREEN_H);
      const a = 0.14 + 0.5 * Math.abs(Math.sin(t * 1.7 + i));
      ctx.fillStyle = i % 4 ? 'rgba(226,208,160,' + (a * 0.7).toFixed(2) + ')' : 'rgba(255,244,196,' + a.toFixed(2) + ')';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }
}

/* 가로등 불빛 — 해질녘 맵에서만 */
function drawLampGlow(map, amb) {
  if (!amb.dusk) return;
  const x0 = Math.floor(G.cam.x / T), x1 = Math.ceil((G.cam.x + SCREEN_W) / T);
  const y0 = Math.floor(G.cam.y / T), y1 = Math.ceil((G.cam.y + SCREEN_H) / T);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (tileAt(map, tx, ty) !== 'L') continue;
      const cx = tx * T + 10, cy = ty * T + 6;
      const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, 36);
      gr.addColorStop(0, 'rgba(255,232,160,0.30)');
      gr.addColorStop(0.5, 'rgba(255,226,150,0.10)');
      gr.addColorStop(1, 'rgba(255,226,150,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(cx - 36, cy - 36, 72, 72);
    }
  }
}

function drawField() {
  const map = mapOf();
  const mc = getMapCanvas(G.mapId);
  const p = G.player;
  const amb = AMBIENCE[map.kind] || AMBIENCE.town;

  ctx.fillStyle = '#0b120c';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.save();
  ctx.translate(-Math.round(G.cam.x), -Math.round(G.cam.y));
  ctx.drawImage(mc, 0, 0);

  /* 배경 소품 (플레이어 뒤) */
  if (typeof drawDecoLayer === 'function') drawDecoLayer('low');
  drawLampGlow(map, amb);

  // 물가 반짝임
  const x0 = Math.floor(G.cam.x / T), x1 = Math.ceil((G.cam.x + SCREEN_W) / T);
  const y0 = Math.floor(G.cam.y / T), y1 = Math.ceil((G.cam.y + SCREEN_H) / T);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (tileAt(map, tx, ty) !== 'w') continue;
      const ph = Math.sin(G.t * 2.2 + tx * 1.7 + ty * 0.9);
      if (ph > 0.4) {
        ctx.fillStyle = 'rgba(200,235,255,0.5)';
        ctx.fillRect(tx * T + 3 + Math.round(ph * 4), ty * T + 6 + (tx % 3) * 4, 5, 1);
      }
      if (ph > 0.86) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillRect(tx * T + 11, ty * T + 14 + (ty % 2) * 2, 3, 1);
      }
    }
  }

  // 숨은 포인트 · 이스터에그 표식 · 전설의 카 심볼
  (map.secrets || []).forEach(s => {
    if (!G.story['secret_' + s.id] && (!s.need || G.story[s.need])) drawSecretSparkle(s.x * T, s.y * T);
  });
  (map.eggs || []).forEach(e => drawEggMarker(e.x * T, e.y * T));
  (map.legendSpots || []).forEach(s => {
    if (!G.story['legend_' + s.id] && (typeof legendUnlocked !== 'function' || legendUnlocked(s.id))) drawLegendSymbol(s.x * T, s.y * T, s.id);
  });

  // NPC
  (map.npcs || []).filter(npcVisible).forEach(n => {
    drawPerson(n.x * T - 2, n.y * T - 10, n.dir || 'down', 0, n.sprite || 'villager');
  });

  // 목표 표시 (!)
  const obj = objective();
  if (obj && obj.npc) {
    (map.npcs || []).filter(npcVisible).forEach(n => {
      if (n.id !== obj.npc) return;
      const y = n.y * T - 34 + Math.sin(G.t * 5) * 2;
      const x = n.x * T + 6;
      ctx.fillStyle = 'rgba(10,10,16,0.35)';
      ctx.fillRect(x + 1, y + 1, 8, 12);
      ctx.fillStyle = '#f2c65c';
      ctx.fillRect(x, y, 8, 12);
      ctx.fillStyle = '#3a2a10';
      ctx.fillRect(x + 3, y + 2, 2, 6);
      ctx.fillRect(x + 3, y + 9, 2, 2);
    });
  }

  // 플레이어
  const pp = playerPixel();
  const frame = Math.floor((p.anim || 0)) % 4;
  drawPerson(pp.x - 2, pp.y - 10, p.dir, frame, 'player');

  /* 배경 소품 (플레이어 앞 · 게이트/배너 등) */
  if (typeof drawDecoLayer === 'function') drawDecoLayer('top');

  // 먼지
  for (const d of dust) {
    const a = 1 - d.t / d.dur;
    ctx.fillStyle = 'rgba(' + d.c + ',' + (a * 0.5).toFixed(2) + ')';
    ctx.fillRect(Math.round(d.x + d.vx * d.t * 30), Math.round(d.y + d.vy * d.t * 30), 2, 2);
  }

  ctx.restore();

  /* 대기광 — 맵마다 다른 공기 */
  if (amb.tint) { ctx.fillStyle = amb.tint; ctx.fillRect(0, 0, SCREEN_W, SCREEN_H); }
  drawAmbientParticles(map.kind);
  if (amb.dusk) {
    const sky = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
    sky.addColorStop(0, 'rgba(30,20,60,0.30)');
    sky.addColorStop(0.55, 'rgba(20,16,44,0.08)');
    sky.addColorStop(1, 'rgba(10,8,24,0.18)');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  }
  ctx.drawImage(vignetteOverlay(amb.vign), 0, 0);

  drawObjectiveBar();
  drawMinimap();
  drawDialog();
}

/* ---------------- 다음 행선지 안내 ---------------- */
const MAP_LINKS = (() => {
  const links = {};
  Object.keys(MAPS).forEach(id => {
    const set = {};
    Object.values(MAPS[id].warps || {}).forEach(w => { if (MAPS[w.to]) set[w.to] = true; });
    links[id] = Object.keys(set);
  });
  return links;
})();

function objectiveTarget() {
  const o = objective();
  if (!o) return null;
  let tmap = null;
  if (o.npc) {
    for (const id of Object.keys(MAPS)) {
      if ((MAPS[id].npcs || []).some(n => n.id === o.npc)) { tmap = id; break; }
    }
  }
  if (!tmap && o.id === 'legendHunt') {
    for (const lid of LEGEND_ORDER) {
      if (G.story['legend_' + lid]) continue;
      for (const id of Object.keys(MAPS)) {
        if ((MAPS[id].legendSpots || []).some(s => s.id === lid)) { tmap = id; break; }
      }
      if (tmap) break;
    }
  }
  if (!tmap) return null;

  if (tmap === G.mapId) {
    if (o.npc) {
      const n = (MAPS[G.mapId].npcs || []).find(nn => nn.id === o.npc && npcVisible(nn));
      if (n) return { map: G.mapId, x: n.x, y: n.y, here: true };
    }
    return null;
  }

  /* 다음 홉 맵으로 가는 가장 가까운 워프 */
  const hop = nextHopMap(G.mapId, tmap);
  if (!hop) return null;
  let best = null, bd = 1e9;
  Object.entries(MAPS[G.mapId].warps || {}).forEach(([k, w]) => {
    if (w.to !== hop) return;
    const [x, y] = k.split(',').map(Number);
    const d = Math.abs(x - G.player.x) + Math.abs(y - G.player.y);
    if (d < bd) { bd = d; best = { x, y }; }
  });
  return best ? { map: G.mapId, x: best.x, y: best.y, here: false, via: hop } : null;
}

const hopCache = {};
function nextHopMap(from, to) {
  const ck = from + '>' + to;
  if (hopCache[ck] !== undefined) return hopCache[ck];
  const q = [[from]];
  const seen = { [from]: true };
  while (q.length) {
    const path = q.shift();
    const cur = path[path.length - 1];
    if (cur === to) { const hop = path.length > 1 ? path[1] : cur; hopCache[ck] = hop; return hop; }
    (MAP_LINKS[cur] || []).forEach(nx => {
      if (seen[nx]) return;
      seen[nx] = true;
      q.push(path.concat([nx]));
    });
  }
  hopCache[ck] = null;
  return null;
}

function dirGlyph(dx, dy) {
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? '→' : '←';
  return dy > 0 ? '↓' : '↑';
}

/* 화면 위쪽 목표 띠 — 어디로 가야 하는지 바로 보이게 */
function drawObjectiveBar() {
  const o = objective();
  if (!o) return;
  const tgt = objectiveTarget();
  let arrow = '';
  if (tgt) arrow = dirGlyph(tgt.x - G.player.x, tgt.y - G.player.y);
  else if (o.where) arrow = '';
  const label = '목표 · ' + (o.where || o.title);
  setFont(8);
  const tw = ctx.measureText(label).width;
  const w = Math.min(168, tw + 24 + (arrow ? 10 : 0));
  const x = 3, y = SCREEN_H - 16;
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = 'rgba(14,18,22,0.78)';
  ctx.fillRect(x, y, w, 13);
  ctx.fillStyle = 'rgba(245,215,110,0.85)';
  ctx.fillRect(x, y, 2, 13);
  fitTxt(label, x + 7, y + 2, w - 22, '#f0e8d0', 8, 'left');
  if (arrow) txt(arrow, x + w - 5, y + 1, '#f5d76e', 'right', 9);
  ctx.globalAlpha = 1;
}

/* 미니맵 — 한 타일 = 1픽셀 */
const miniCache = {};
function miniBase(mapId) {
  if (miniCache[mapId]) return miniCache[mapId];
  const grid = MAPS[mapId].grid;
  const w = grid[0].length, h = grid.length;
  const c = document.createElement('canvas');
  c.width = w + 4; c.height = h + 4;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(8,12,16,0.86)';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(170,180,160,0.5)';
  g.fillRect(0, 0, c.width, 1); g.fillRect(0, c.height - 1, c.width, 1);
  g.fillRect(0, 0, 1, c.height); g.fillRect(c.width - 1, 0, 1, c.height);
  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      const ch = grid[ty][tx];
      let col;
      if (ch === '=' || ch === '>') col = 'rgba(176,184,198,0.95)';
      else if (ch === 'w') col = 'rgba(88,156,196,0.95)';
      else if ('#boSLfhpTw'.includes(ch)) col = 'rgba(46,60,46,0.95)';
      else if (ch === '~') col = 'rgba(186,160,110,0.85)';
      else col = 'rgba(196,220,160,0.62)';
      g.fillStyle = col;
      g.fillRect(2 + tx, 2 + ty, 1, 1);
    }
  }
  miniCache[mapId] = c;
  return c;
}

function drawMinimap() {
  const map = mapOf();
  const grid = map.grid;
  const w = grid[0].length, h = grid.length;
  const pw = w + 4, ph = h + 4;
  const x = SCREEN_W - pw - 3, y = 3;
  ctx.globalAlpha = 0.88;
  ctx.drawImage(miniBase(G.mapId), x, y);
  const tgt = objectiveTarget();
  if (tgt && tgt.map === G.mapId && Math.sin(G.t * 5) > -0.35) {
    ctx.fillStyle = '#f5d76e';
    ctx.fillRect(x + 1 + tgt.x, y + 1 + tgt.y, 3, 3);
  }
  ctx.fillStyle = Math.sin(G.t * 6) > 0 ? '#ffffff' : '#e0483a';
  ctx.fillRect(x + 1 + G.player.x, y + 1 + G.player.y, 3, 3);
  ctx.globalAlpha = 1;
}

/* ---------------- 대화 ---------------- */
function say(lines, opts) {
  opts = opts || {};
  const portrait = opts.portrait !== undefined ? opts.portrait : portraitKindFor(opts.name);
  const wrapW = portrait ? 170 : 206;
  const wrapped = [];
  lines.forEach(l => { wrapLines(l, wrapW, 11).forEach(x => wrapped.push(x)); });
  const pages = [];
  for (let i = 0; i < wrapped.length; i += 3) pages.push(wrapped.slice(i, i + 3));
  if (!pages.length) pages.push(['']);
  G.dialog = {
    pages, page: 0, reveal: 0, done: false,
    name: opts.name || null, onDone: opts.onDone || null, speed: (opts.speed || 60) * textSpeedMult(),
    portrait, expr: opts.expr || 'normal',
  };
  if (opts.cine) G.dialog.cine = true;
}

/* ---------------- 선택지 ---------------- */
function choose(lines, options, opts) {
  opts = opts || {};
  const portrait = opts.portrait !== undefined ? opts.portrait : portraitKindFor(opts.name);
  const wrapW = portrait ? 168 : 202;
  const wrapped = [];
  lines.forEach(l => { wrapLines(l, wrapW, 10).forEach(x => wrapped.push(x)); });
  while (wrapped.length > 2) wrapped.pop();
  G.dialog = {
    pages: [wrapped.length ? wrapped : ['']], page: 0, reveal: 0, done: false,
    name: opts.name || null, speed: 90, portrait, expr: opts.expr || 'tense',
    choice: { options: options.map(o => ({ label: o.label })), cursor: opts.cursor || 0 },
    onPick: (i) => { if (opts.onPick) opts.onPick(i, options[i]); },
  };
  Snd.play('select');
}

function updateDialog(dt) {
  const d = G.dialog;
  if (!d) return;
  const target = (d.pages[d.page] || []).join('').length;
  if (d.reveal < target) {
    d.reveal = Math.min(target, d.reveal + dt * d.speed);
    d.done = d.reveal >= target;
  } else d.done = true;
}

function dialogInput(act) {
  const d = G.dialog;
  if (!d) return false;
  if (!d.done) { d.reveal = 999; d.done = true; return true; }
  if (d.choice) {
    const c = d.choice, n = c.options.length;
    if (act === 'up') { c.cursor = (c.cursor + n - 1) % n; Snd.play('cursor'); return true; }
    if (act === 'down') { c.cursor = (c.cursor + 1) % n; Snd.play('cursor'); return true; }
    if (act === 'a' || act === 'b' || act === 'start') {
      Snd.play('select');
      const pick = c.cursor, cb = d.onPick;
      G.dialog = null;
      if (cb) cb(pick);
      return true;
    }
    return true;
  }
  if (act && act !== 'a' && act !== 'b' && act !== 'start') return true;
  if (d.page < d.pages.length - 1) {
    d.page++; d.reveal = 0; d.done = false;
    Snd.play('cursor');
    return true;
  }
  const cb = d.onDone;
  G.dialog = null;
  if (cb) cb();
  return true;
}

/* ---------------- 이동 ---------------- */
/* 칸 이동 시작. carry = 이미 지나온 시간(초) → 다음 칸으로 이월 */
function beginStep(dir, carry) {
  const p = G.player;
  p.dir = dir;
  const d = DIRS[dir];
  const nx = p.x + d.x, ny = p.y + d.y;
  const map = mapOf();
  const blocker = npcAt(map, nx, ny);
  if (blocker) {
    if (blocker.story) {
      const flag = (typeof SCENE_FLAG !== 'undefined') ? SCENE_FLAG[blocker.story] : null;
      if (!flag || !G.story[flag]) {
        blocker.dir = opposite(dir);
        Snd.play('bump');
        runScene(blocker.story);
        return false;
      }
    }
    p.blockedDir = dir;
    if (!carry) Snd.play('bump');
    return false;
  }
  if (!walkable(nx, ny)) {
    p.blockedDir = dir;
    if (!carry) Snd.play('bump');
    return false;
  }
  const t0 = clamp((carry || 0) / MOVE_DUR, 0, 0.97);
  p.moving = { fx: p.x, fy: p.y, tx: nx, ty: ny, t: t0, dur: MOVE_DUR };
  G.meta.steps = (G.meta.steps || 0) + 1;
  if (G.meta.steps % 2 === 0) Snd.play('step');
  const here = tileAt(map, p.x, p.y);
  if (here === '~' && dust.length < 20) {
    dust.push({ x: p.x * T + 8, y: p.y * T + 18, vx: rnd(-1, 1), vy: rnd(-0.4, 0.2), t: 0, dur: 0.5, c: '180,150,110' });
  }
  return true;
}

/* 한 프레임 진행. 칸에 도착해도 방향을 계속 누르고 있으면 넘친 시간을 이월해 곧바로 다음 칸으로 */
function updateField(dt) {
  const p = G.player;
  let remain = Math.min(dt, 0.1);
  let moved = 0;
  let guard = 0;

  while (guard++ < 8) {
    if (!p.moving) {
      const dir = (!G.dialog && !G.scene && G.mode === 'FIELD') ? Input.dir() : null;
      if (!dir || p.blockedDir === dir) break;
      if (!beginStep(dir, 0)) break;
    }
    const mv = p.moving;
    const need = (1 - mv.t) * mv.dur;
    if (remain < need) {
      mv.t += remain / mv.dur;
      moved += remain / mv.dur;
      remain = 0;
      break;
    }
    moved += 1 - mv.t;
    remain -= need;
    p.x = mv.tx; p.y = mv.ty;
    p.moving = null;
    if (!onArrive()) break;          /* 대화/씬/워프/조우가 끼면 멈춘다 */
  }

  if (moved > 0) p.anim = (p.anim || 0) + moved * 2;
  if (!p.moving && !Input.dir()) p.anim = 0;

  /* 카메라: 플레이어를 정확히 따라간다 (지연·떨림 없음) */
  G.cam = camTarget();

  for (let i = dust.length - 1; i >= 0; i--) {
    dust[i].t += dt;
    if (dust[i].t > dust[i].dur) dust.splice(i, 1);
  }
}

/* 호환용 */
function tryMove(dir) {
  if (G.dialog || G.scene) return;
  if (G.player.moving) return;
  if (!beginStep(dir, 0)) return;
}

let posSaveAt = 0;
function savePosThrottled() {
  const now = performance.now();
  if (now - posSaveAt < 900) return;
  posSaveAt = now;
  savePart('pos');
}

/* 도착 처리. true를 돌려주면 계속 걸어도 된다 */
function onArrive() {
  const map = mapOf();
  const p = G.player;
  const key = p.x + ',' + p.y;
  savePosThrottled();

  const warp = map.warps && map.warps[key];
  if (warp) { doWarp(warp); return false; }

  if (!G.scene) {
    const spot = (typeof storySpotAt === 'function') ? storySpotAt(G.mapId, p.x, p.y) : null;
    if (spot) { runScene(spot); return false; }
  }

  const trg = map.triggers && map.triggers[key];
  if (trg) { handleTrigger(trg); return false; }

  const t = tileAt(map, p.x, p.y);
  if (t === ',' && map.enc) {
    if (G.flags.encCool > 0) { G.flags.encCool--; return true; }
    if (Math.random() < 0.17) {
      G.flags.encCool = 2;
      startWildBattle();
      return false;
    }
  }
  return true;
}

function doWarp(w) {
  G.mapId = w.to;
  G.player.x = w.x; G.player.y = w.y; G.player.dir = w.dir || 'down';
  G.player.moving = null;
  G.player.anim = 0;
  snapCamera();
  savePart('pos');
  posSaveAt = performance.now();
  Snd.play('warp');
  updateHUD();
  flash('#ffffff', 0.18);
}

/* ---------------- 상호작용 ---------------- */
function facingTile() {
  const d = DIRS[G.player.dir];
  return { x: G.player.x + d.x, y: G.player.y + d.y };
}

function interact() {
  if (G.dialog || G.scene) return;
  const map = mapOf();
  const here = map.triggers && map.triggers[G.player.x + ',' + G.player.y];
  if (here && (here.act === 'heal' || here.act === 'shop')) { handleTrigger(here); return; }
  const f = facingTile();

  /* 전설의 카 · 숨은 포인트 · 이스터에그 (바라보거나 발밑에 있으면) */
  const lg = legendSpotAt(map, f.x, f.y) || legendSpotAt(map, G.player.x, G.player.y);
  if (lg) { runLegend(lg.id); return; }
  const sec = secretSpotAt(map, f.x, f.y) || secretSpotAt(map, G.player.x, G.player.y);
  if (sec) { claimSecret(sec); return; }
  const egg = eggSpotAt(map, f.x, f.y) || eggSpotAt(map, G.player.x, G.player.y);
  if (egg) {
    Snd.play('select');
    say(egg.lines, { name: egg.name || '조사' });
    return;
  }

  const npc = npcAt(map, f.x, f.y);
  if (npc) {
    npc.dir = opposite(G.player.dir);
    if (npc.story) {
      const flag = (typeof SCENE_FLAG !== 'undefined') ? SCENE_FLAG[npc.story] : null;
      if (!flag || !G.story[flag]) { runScene(npc.story); return; }
    }
    if (npc.trainer) { startTrainerBattle(npc.trainer, npc); return; }
    say(npc.lines || ['...'], { name: npc.name });
    return;
  }
  const trg = map.triggers && map.triggers[f.x + ',' + f.y];
  if (trg) { handleTrigger(trg); return; }
  const t = tileAt(map, f.x, f.y);
  if (t === 'S') { Snd.play('bump'); return; }
}

/* ---------------- 숨은 아이템 획득 ---------------- */
function claimSecret(s) {
  if (!s || G.story['secret_' + s.id]) return;
  G.story['secret_' + s.id] = true;
  saveStory();
  savePart('meta');
  const r = s.reward || {};
  const lines = (s.lines || []).slice();
  let got = '';
  if (r.k === 'key') {
    const n = r.n || 1;
    G.bag.keys[r.id] = (G.bag.keys[r.id] || 0) + n;
    got = `${(typeof KEY_INFO !== 'undefined' && KEY_INFO[r.id]) ? KEY_INFO[r.id].n : '차키'} ${n}개를 얻었다!`;
  } else if (r.k === 'item') {
    const n = r.n || 1;
    G.bag.items[r.id] = (G.bag.items[r.id] || 0) + n;
    got = `${(ITEM_INFO[r.id] || {}).n || '아이템'} ${n}개를 얻었다!`;
  } else if (r.k === 'credit') {
    G.bag.credits += (r.n || 0);
    got = `${r.n} 크레딧을 얻었다!`;
  }
  if (got) lines.push(got);
  savePart('bag');
  updateHUD();
  Snd.play(r.k === 'credit' ? 'money' : 'catch');
  say(lines, { name: s.name || '숨은 물건', onDone: () => { if (typeof afterSecretClaim === 'function') afterSecretClaim(s); } });
}

function opposite(d) {
  return { up: 'down', down: 'up', left: 'right', right: 'left' }[d] || 'down';
}

function handleTrigger(trg) {
  if (trg.act === 'heal') {
    healParty();
    Snd.play('heal');
    saveAll();
    updateHUD();
    say(['어서 오세요!', '파티 자동차를 전부 정비했습니다. 엔진도 차키도 새것처럼!'], { name: '정비소' });
  } else if (trg.act === 'shop') {
    openShop();
  } else if (trg.act === 'lab') {
    const caught = dexCount();
    const lines = [`어서 오게. 도감은 ${caught}/${DEX_TOTAL} 채웠군.`];
    if (caught >= DEX_TOTAL) lines.push('전부 모았다고?! 자네는 진짜 차신이야!');
    else if (caught >= 20) lines.push('훌륭하군! 이제 슈퍼카와 전설만 남았어.');
    else lines.push('풀숲과 서킷, 험로를 오가며 차키를 던져 보게.');
    lines.push('상성은 스포츠→머슬→오프로드→클래식→전동→스포츠 순환이라네.');
    const clues = ['clueF40', 'clueMcl', 'clueChi'].filter(k => G.story[k]).length;
    if (clues > 0) lines.push(`블랙피스톤이 노린 ECU 단서를 ${clues}/3 확인했군.`);
    if (caught < DEX_TOTAL) lines.push('그리고… 각 지역 깊은 곳에 전설의 카 세 대가 잠들어 있다네. 마스터 키를 아껴 두게.');
    const nL = (typeof legendsCaught === 'function') ? legendsCaught() : 0;
    if (nL > 0) lines.push(`전설의 심장을 ${nL}/3 지켰군. 그 심장들이 자네를 기억할 걸세.`);
    if (nL >= 3 && G.story.champDone && !G.story.masterDone) lines.push('세 대가 모두 모였네. 챔피언 서킷에서 기다리겠네 — 마지막 주행을 하지.');
    if (G.meta.title) lines.push(`자네의 칭호는 「${G.meta.title}」이라네.`);
    const obj = objective();
    if (obj) lines.push(`지금 할 일은 말이지, ${obj.text}`);
    say(lines, { name: '차박사' });
  } else if (trg.act === 'sign') {
    say(trg.lines || ['...'], { name: '표지판' });
  }
}
