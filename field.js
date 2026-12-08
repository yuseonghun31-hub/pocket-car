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
const T = 20;

function groundOf(kind) {
  return kind === 'offroad' ? '#b0925f' : '#78a851';
}

function drawTile(g, ch, px, py, kind, tx, ty, grid) {
  const at = (dx, dy) => {
    const yy = ty + dy, xx = tx + dx;
    if (yy < 0 || yy >= grid.length) return '#';
    const row = grid[yy];
    if (xx < 0 || xx >= row.length) return '#';
    return row[xx];
  };
  const F = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(px + x, py + y, w, h); };
  const h = ((tx * 7 + ty * 13) % 5);
  const dirt = kind === 'offroad';
  const grass = dirt ? '#b0925f' : '#78a851';
  const grass2 = dirt ? '#a08150' : '#668f42';
  const isRoad = ch === '=' || ch === '>';

  /* ---------- 지면 ---------- */
  if (isRoad) {
    const road = kind === 'circuit' || kind === 'champion' ? '#5f6472' : '#767c88';
    F(0, 0, 20, 20, road);
    F(0, 0, 20, 1, shade(road, 0.14));
    // 노면 질감
    F(3 + h, 6, 2, 1, shade(road, -0.12));
    F(12, 12 + (h % 3), 3, 1, shade(road, -0.1));
    const up = at(0, -1), down = at(0, 1), left = at(-1, 0), right = at(1, 0);
    const rU = up === '=' || up === '>', rD = down === '=' || down === '>',
          rL = left === '=' || left === '>', rR = right === '=' || right === '>';
    const curve = kind === 'circuit' || kind === 'champion';
    // 연석 · 흰 선
    if (!rU) { F(0, 0, 20, 2, curve ? '#e8e4d8' : '#d8d4c4'); if (curve) F(0, 2, 20, 1, '#c0392b'); }
    if (!rD) { F(0, 18, 20, 2, curve ? '#e8e4d8' : '#d8d4c4'); if (curve) F(0, 17, 20, 1, '#c0392b'); }
    if (!rL) { F(0, 0, 2, 20, curve ? '#e8e4d8' : '#d8d4c4'); if (curve) F(2, 0, 1, 20, '#c0392b'); }
    if (!rR) { F(18, 0, 2, 20, curve ? '#e8e4d8' : '#d8d4c4'); if (curve) F(17, 0, 1, 20, '#c0392b'); }
    // 가운데 점선
    if (rL && rR) {
      const dash = ((tx % 2) === 0) ? 7 : 0;
      if (dash) F(2, 9, 8, 2, curve ? '#f0ead8' : '#e8e2c8');
    } else if (rU && rD) {
      if ((ty % 2) === 0) F(9, 2, 2, 8, curve ? '#f0ead8' : '#e8e2c8');
    }
    if (ch === '>') { F(4, 4, 2, 12, '#f2ecd8'); F(9, 5, 2, 10, '#f2ecd8'); }
    return;
  }
  if (ch === 'w') {
    F(0, 0, 20, 20, '#3f6f92');
    F(0, 2, 20, 2, '#4c80a4');
    F(2, 7, 6, 1, '#6fa8c8'); F(11, 12, 6, 1, '#6fa8c8');
    F(0, 17, 20, 3, '#35607f');
    F(6, 4, 2, 1, '#a8d4e8');
    return;
  }
  if (ch === ',') {
    const gb = h % 3 === 0 ? '#4a7730' : (h % 3 === 1 ? '#46722c' : '#4d7b33');
    F(0, 0, 20, 20, gb);
    const ox = (tx * 5 + ty * 3) % 4;
    const oy = (tx * 7 + ty * 11) % 4;
    const tuft = (x, y, k) => {
      F(x, y + k, 1, 9 - k, '#2f5a20'); F(x + 2, y + 2, 1, 6, '#6aa042');
      F(x + 4, y + 1, 1, 8 - k, '#3c6b26'); F(x + 6, y + 3, 1, 5, '#7ab84c');
      F(x + 1, y + 5, 1, 3, '#4f8434');
    };
    tuft(ox, 2 + oy, 1);
    tuft(9 - ox, 7 - oy, 2);
    tuft(3 + oy, 11 + (h % 2), 0);
    if (h === 1) { F(15, 4, 1, 7, '#3c6b26'); F(16, 6, 1, 5, '#6aa042'); }
    if (h === 3) { F(1, 15, 3, 1, '#2f5a20'); F(13, 17, 4, 1, '#2f5a20'); }
    return;
  }
  if (ch === '~') {
    const p = ((tx * 3 + ty * 5) % 11);
    F(0, 0, 20, 20, '#b59663');
    if (p === 0) F(0, 0, 20, 20, '#b99b68');
    if (p === 7) F(0, 0, 20, 20, '#b0925f');
    F(2 + (h % 6), 3 + (h % 4) * 4, 2, 1, '#c9aa78');
    F(12 - (h % 3), 8 + (h % 5) * 2, 3, 1, '#a3854f');
    F(7, 16, 2, 1, '#cbb48c');
    if (h === 0) { F(4, 7, 3, 2, '#8a6c40'); F(5, 7, 1, 1, '#cbb48c'); }
    if (h === 3) { F(13, 11, 3, 2, '#96784a'); F(14, 11, 1, 1, '#c9b48c'); }
    if (h === 4) { F(2, 17, 2, 1, '#7e6238'); F(16, 5, 2, 1, '#7e6238'); }
    if (p === 3) { F(6, 6, 1, 5, '#8a7a4a'); F(8, 8, 1, 3, '#9a8a5a'); F(7, 10, 1, 2, '#8a7a4a'); }
    if (p === 5) { F(15, 14, 1, 4, '#8a7a4a'); F(13, 16, 1, 2, '#9a8a5a'); }
    return;
  }
  if (ch === 'b' || ch === 'd') {
    const up = at(0, -1), down = at(0, 1);
    const isRoof = down === 'b' || down === 'd';
    const isTop = up !== 'b' && up !== 'd';
    if (isRoof) {
      F(0, 0, 20, 20, '#b0453a');
      for (let yy = 3; yy < 20; yy += 5) {
        F(0, yy, 20, 1, '#93382d');
        const off = ((yy / 5) % 2 === 0) ? 0 : 5;
        for (let xx = off; xx < 20; xx += 10) F(xx, yy + 1, 2, 4, '#c05a4a');
      }
      if (isTop) { F(0, 0, 20, 4, '#7d2c22'); F(0, 4, 20, 1, '#e0a08a'); }
      else { F(0, 0, 20, 1, '#a83f34'); }
    } else {
      F(0, 0, 20, 20, '#f0e6cc');
      F(0, 0, 20, 3, '#c8bca0');
      F(0, 17, 20, 3, '#d9cdaf');
      if (ch === 'd') {
        F(5, 3, 10, 17, '#5e3d22');
        F(6, 4, 8, 16, '#7d5330');
        F(6, 4, 8, 1, '#4a2f1a');
        F(6, 8, 8, 1, '#9a6c42');
        F(12, 12, 1, 2, '#e0c060');
      } else {
        const win = (x) => {
          F(x, 5, 7, 6, '#6f8794'); F(x + 1, 6, 5, 4, '#9db8c4');
          F(x + 1, 6, 2, 2, '#cfe4ee'); F(x, 11, 7, 1, '#546874');
        };
        const h2 = (tx * 5 + ty * 3) % 2;
        if (h2 === 0) { win(2); F(13, 12, 5, 2, '#b8a98c'); }
        else { win(11); F(2, 12, 5, 2, '#b8a98c'); }
        // 처마
        F(0, 3, 20, 1, '#c8bca0');
      }
    }
    return;
  }
  if (ch === 'o') {
    F(0, 0, 20, 20, grass);
    F(0, 19, 20, 1, grass2);
    F(4, 6, 12, 11, '#8b8a86');
    F(5, 4, 10, 10, '#a5a49f');
    F(6, 5, 4, 3, '#c0bfb8');
    F(4, 15, 12, 3, '#6f6e6a');
    F(16, 15, 3, 2, '#98978f');
    return;
  }
  if (ch === 'S') {
    F(0, 0, 20, 20, grass);
    F(9, 10, 2, 9, '#7a5a30');
    F(2, 3, 16, 9, '#d8c9a4');
    F(2, 3, 16, 2, '#8a6c40');
    F(4, 6, 11, 1, '#6f5836');
    F(4, 8, 8, 1, '#6f5836');
    F(2, 12, 16, 1, '#b09a70');
    return;
  }
  if (ch === 'L') {
    F(0, 0, 20, 20, grass);
    F(9, 2, 2, 18, '#4a4d55');
    F(8, 19, 4, 1, '#3a3d44');
    F(6, 0, 8, 3, '#5c6068');
    F(7, 1, 6, 1, '#ffe89a');
    F(8, 3, 4, 1, '#ffd45e');
    return;
  }
  if (ch === 'f') {
    F(0, 0, 20, 20, grass);
    F(0, 8, 20, 3, '#a4825a');
    F(0, 8, 20, 1, '#c09a6a');
    F(2, 4, 3, 13, '#8a6a44');
    F(15, 4, 3, 13, '#8a6a44');
    F(2, 5, 3, 1, '#b08b5c');
    F(15, 5, 3, 1, '#b08b5c');
    return;
  }
  if (ch === 'h') {
    F(0, 0, 20, 20, grass);
    F(1, 1, 18, 18, '#356b2e');
    F(2, 0, 16, 3, '#3f7a34');
    F(3, 4, 4, 3, '#4d8f3e');
    F(11, 7, 5, 3, '#4d8f3e');
    F(5, 12, 4, 3, '#2c5a24');
    F(13, 14, 4, 2, '#4d8f3e');
    F(1, 18, 18, 2, '#2a5222');
    return;
  }
  if (ch === 'p') {
    F(0, 0, 20, 20, '#a8a094');
    F(0, 0, 20, 2, '#c0b8aa');
    F(2, 2, 16, 16, '#8a8276');
    // 화단
    F(4, 5, 12, 11, '#4a3a26');
    F(5, 6, 3, 3, '#3f6b2c'); F(11, 9, 3, 3, '#3f6b2c');
    F(8, 12, 3, 2, '#3f6b2c');
    F(6, 7, 2, 2, '#e05a5a'); F(12, 10, 2, 2, '#e8c04a'); F(9, 13, 2, 2, '#e07ac0');
    return;
  }
  if (ch === 'T') {
    F(0, 0, 20, 20, grass);
    const tire = (x, y) => {
      F(x, y, 9, 9, '#1d1e22');
      F(x + 1, y + 1, 7, 7, '#2c2e34');
      F(x + 2, y + 2, 5, 5, '#141518');
      F(x + 3, y + 3, 3, 3, '#3a3d44');
    };
    tire(2, 8); tire(9, 3); tire(9, 10);
    F(2, 17, 16, 1, '#2a2a2e');
    return;
  }
  if (ch === '#') {
    F(0, 0, 20, 20, grass);
    F(0, 19, 20, 1, grass2);
    // 그루터기 + 수관 (위로 솟게)
    F(8, 14, 4, 6, '#5a4227');
    F(8, 14, 4, 1, '#6f5333');
    F(4, 2, 12, 12, '#2f5b2c');
    F(2, 5, 16, 7, '#2f5b2c');
    F(3, 3, 14, 4, '#3a6b32');
    F(5, 6, 8, 5, '#3f7a36');
    F(6, 7, 4, 2, '#4d8b42');
    F(4, 12, 12, 3, '#26492a');
    F(2, 8, 3, 3, '#356b30');
    F(15, 9, 3, 3, '#356b30');
    return;
  }
  /* 기본 풀 */
  F(0, 0, 20, 20, grass);
  if (h === 0) { F(3, 6, 2, 2, '#8cb85e'); F(13, 12, 2, 2, '#8cb85e'); F(9, 3, 1, 2, '#8cb85e'); }
  else if (h === 1) { F(10, 5, 1, 4, '#8cbb62'); F(4, 13, 1, 3, '#8cbb62'); }
  else if (h === 2) { F(5, 12, 4, 1, '#6a9448'); F(14, 6, 3, 1, '#6a9448'); F(2, 17, 2, 1, '#6a9448'); }
  else if (h === 3) { F(7, 9, 2, 2, '#a8d070'); F(15, 15, 2, 1, '#86b45c'); }
  else if (h === 4) { F(2, 3, 1, 3, '#6a9448'); F(17, 9, 1, 2, '#8cbb62'); F(11, 16, 1, 2, '#6a9448'); }
}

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
    }
  });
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

function drawField() {
  const map = mapOf();
  const mc = getMapCanvas(G.mapId);
  const p = G.player;

  ctx.fillStyle = '#0b120c';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.save();
  ctx.translate(-Math.round(G.cam.x), -Math.round(G.cam.y));
  ctx.drawImage(mc, 0, 0);

  /* 배경 소품 (플레이어 뒤) */
  if (typeof drawDecoLayer === 'function') drawDecoLayer('low');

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
    }
  }

  // 숨은 포인트 · 이스터에그 표식 · 전설의 카 심볼
  (map.secrets || []).forEach(s => {
    if (!G.story['secret_' + s.id]) drawSecretSparkle(s.x * T, s.y * T);
  });
  (map.eggs || []).forEach(e => drawEggMarker(e.x * T, e.y * T));
  (map.legendSpots || []).forEach(s => {
    if (!G.story['legend_' + s.id]) drawLegendSymbol(s.x * T, s.y * T, s.id);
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
    ctx.fillStyle = `rgba(${d.c},${a * 0.5})`;
    ctx.fillRect(Math.round(d.x + d.vx * d.t * 30), Math.round(d.y + d.vy * d.t * 30), 2, 2);
  }

  ctx.restore();

  // 채집 표시: 풀숲에서 흔들림
  drawDialog();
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
    name: opts.name || null, onDone: opts.onDone || null, speed: opts.speed || 60,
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
  say(lines, { name: s.name || '숨은 물건' });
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
