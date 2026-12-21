/* =========================================================
   POCKET CAR — deco.js
   맵 배경 소품 · 전설의 카 심볼 · 숨은 포인트 · 이스터에그 표식
   ========================================================= */

/* 소품 크기(타일) · 통행 차단 여부 */
const DECO_SIZE = {
  fountain: [3, 2], showroom: [4, 2], gasstation: [4, 2], grandstand: [5, 1],
  pitbox: [6, 1], cliff: [3, 2], logbridge: [4, 1], checkergate: [6, 1],
  trophy: [2, 1], startlight: [1, 1], lighthouse: [2, 3], boat: [2, 1],
  casino: [4, 3], castle: [3, 3], neon: [2, 2], palm: [1, 2],
};
const DECO_SOLID = {
  fountain: 1, showroom: 1, bench: 1, mailbox: 1, planter: 1, gasstation: 1,
  milestone: 1, startlight: 1, grandstand: 1, pitbox: 1, cliff: 1, cactus: 1,
  trophy: 1, spotlight: 1, flag: 1, tirewall: 1, lighthouse: 1, parasol: 1,
  casino: 1, castle: 1, neon: 1, palm: 1,
};
const DECO_TOP = { checkergate: 1, banner: 1 };

function decoSize(p) { return DECO_SIZE[p.t] || [1, 1]; }

function decoAt(map, x, y) {
  for (const p of (map.deco || [])) {
    const s = decoSize(p);
    if (x >= p.x && x < p.x + s[0] && y >= p.y && y < p.y + s[1]) return p;
  }
  return null;
}
function decoSolidAt(map, x, y) {
  const p = decoAt(map, x, y);
  return !!(p && DECO_SOLID[p.t]);
}
function legendSpotAt(map, x, y) {
  return (map.legendSpots || []).find(s => s.x === x && s.y === y && !G.story['legend_' + s.id] && (typeof legendUnlocked !== 'function' || legendUnlocked(s.id))) || null;
}
function secretSpotAt(map, x, y) {
  return (map.secrets || []).find(s => s.x === x && s.y === y && !G.story['secret_' + s.id] && (!s.need || G.story[s.need])) || null;
}
function eggSpotAt(map, x, y) {
  return (map.eggs || []).find(s => s.x === x && s.y === y) || null;
}

/* ---------------- 소품 그리기 ---------------- */
function dFountain(c, ox, oy) {
  const t = G.t;
  c.fillStyle = 'rgba(20,30,20,0.16)';
  c.beginPath(); c.ellipse(ox + 30, oy + 34, 28, 7, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#9a958c';
  c.beginPath(); c.ellipse(ox + 30, oy + 27, 27, 11, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#c3bdb0';
  c.beginPath(); c.ellipse(ox + 30, oy + 25, 24, 9, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#2f6f8c';
  c.beginPath(); c.ellipse(ox + 30, oy + 25, 20, 7, 0, 0, Math.PI * 2); c.fill();
  /* 물결 */
  for (let i = 0; i < 3; i++) {
    const k = ((t * 0.55 + i / 3) % 1);
    c.strokeStyle = `rgba(200,240,255,${0.55 * (1 - k)})`;
    c.lineWidth = 1;
    c.beginPath(); c.ellipse(ox + 30, oy + 25, 4 + k * 16, 1.5 + k * 5, 0, 0, Math.PI * 2); c.stroke();
  }
  /* 기둥과 위 그릇 */
  c.fillStyle = '#8f8a80'; c.fillRect(ox + 27, oy + 10, 6, 15);
  c.fillStyle = '#bdb7aa'; c.fillRect(ox + 27, oy + 10, 2, 15);
  c.fillStyle = '#a39d92'; c.fillRect(ox + 23, oy + 21, 14, 3);
  c.fillStyle = '#c3bdb0'; c.beginPath(); c.ellipse(ox + 30, oy + 10, 9, 4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#5f97b0'; c.beginPath(); c.ellipse(ox + 30, oy + 10, 6, 2.4, 0, 0, Math.PI * 2); c.fill();
  /* 물줄기 */
  const jh = 10 + Math.sin(t * 3) * 2;
  c.fillStyle = 'rgba(226,246,255,0.85)'; c.fillRect(ox + 29, oy + 10 - jh, 2, jh);
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(ox + 29, oy + 10 - jh, 1, 2);
  for (let i = 0; i < 10; i++) {
    const ph = (t * 1.3 + i * 0.37) % 1;
    const a = (i / 10) * Math.PI * 2;
    const r = 3 + ph * 15;
    const x = ox + 30 + Math.cos(a) * r;
    const y = oy + 10 + Math.sin(a) * r * 0.4 + ph * ph * 15;
    c.fillStyle = `rgba(220,245,255,${0.85 * (1 - ph)})`;
    c.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
}

function dShowroom(c, ox, oy) {
  const W = 80, H = 40, t = G.t;
  c.fillStyle = 'rgba(20,30,20,0.16)'; c.fillRect(ox + 2, oy + 37, W - 4, 3);
  c.fillStyle = '#e6e2d6'; c.fillRect(ox, oy + 6, W, H - 6);
  c.fillStyle = '#2f3a46'; c.fillRect(ox, oy + 2, W, 6);
  c.fillStyle = '#4a5a6a'; c.fillRect(ox, oy + 2, W, 2);
  c.fillStyle = '#f2c65c'; c.fillRect(ox + 26, oy + 3, 28, 4);
  c.fillStyle = '#7a5c10'; c.fillRect(ox + 29, oy + 4, 22, 1);
  c.fillStyle = '#2b3d4a'; c.fillRect(ox + 4, oy + 11, W - 8, 23);
  c.fillStyle = '#54748a'; c.fillRect(ox + 5, oy + 12, W - 10, 21);
  c.fillStyle = 'rgba(200,230,245,0.32)';
  for (let i = 0; i < 3; i++) {
    const x = ox + 8 + ((t * 9 + i * 27) % (W - 22));
    c.fillRect(Math.round(x), oy + 12, 2, 21);
  }
  c.fillStyle = '#22303a'; [22, 40, 56].forEach(x => c.fillRect(ox + x, oy + 11, 2, 23));
  /* 전시차 실루엣 */
  c.fillStyle = '#16232c';
  c.fillRect(ox + 8, oy + 26, 12, 5); c.fillRect(ox + 10, oy + 23, 8, 4);
  c.fillRect(ox + 26, oy + 27, 12, 4); c.fillRect(ox + 28, oy + 24, 8, 4);
  c.fillStyle = '#8fb0c4';
  c.fillRect(ox + 11, oy + 24, 4, 1); c.fillRect(ox + 29, oy + 25, 4, 1);
  c.fillStyle = '#0e161c';
  [[9, 31], [16, 31], [27, 31], [34, 31]].forEach(([x, y]) => c.fillRect(ox + x, oy + y, 3, 3));
  /* 출입문 */
  c.fillStyle = '#3b4a56'; c.fillRect(ox + 60, oy + 19, 12, 15);
  c.fillStyle = '#8fb4c8'; c.fillRect(ox + 62, oy + 21, 8, 9);
  c.fillStyle = '#d8e8f0'; c.fillRect(ox + 62, oy + 21, 8, 1);
  c.fillStyle = '#b9b4a6'; c.fillRect(ox, oy + 34, W, 4);
  c.fillStyle = '#a19c8f'; c.fillRect(ox, oy + 38, W, 2);
}

function dBench(c, ox, oy) {
  const x = ox + 2, y = oy + 6;
  c.fillStyle = 'rgba(20,30,20,0.2)'; c.fillRect(x, y + 12, 16, 2);
  c.fillStyle = '#7a5a38'; c.fillRect(x, y + 4, 16, 3);
  c.fillStyle = '#a8825a'; c.fillRect(x, y + 4, 16, 1);
  c.fillStyle = '#7a5a38'; c.fillRect(x, y + 8, 16, 3);
  c.fillStyle = '#b08b5c'; c.fillRect(x, y + 8, 16, 1);
  c.fillStyle = '#5a5f66'; c.fillRect(x + 1, y + 11, 2, 4); c.fillRect(x + 13, y + 11, 2, 4);
}

function dMailbox(c, ox, oy) {
  c.fillStyle = 'rgba(20,30,20,0.2)'; c.fillRect(ox + 4, oy + 18, 12, 2);
  c.fillStyle = '#5a5f66'; c.fillRect(ox + 9, oy + 10, 3, 9);
  c.fillStyle = '#c0392b'; c.fillRect(ox + 5, oy + 3, 11, 9);
  c.fillStyle = '#e05a4a'; c.fillRect(ox + 5, oy + 3, 11, 2);
  c.fillStyle = '#7d2318'; c.fillRect(ox + 4, oy + 2, 13, 2);
  c.fillStyle = '#2a2a30'; c.fillRect(ox + 8, oy + 7, 6, 1);
  c.fillStyle = '#f0e6d0'; c.fillRect(ox + 13, oy + 9, 2, 2);
}

function dPlanter(c, ox, oy) {
  c.fillStyle = 'rgba(20,30,20,0.2)'; c.fillRect(ox + 3, oy + 17, 14, 2);
  c.fillStyle = '#8a8276'; c.fillRect(ox + 4, oy + 11, 12, 7);
  c.fillStyle = '#a8a094'; c.fillRect(ox + 4, oy + 11, 12, 2);
  c.fillStyle = '#4a3a26'; c.fillRect(ox + 5, oy + 10, 10, 2);
  c.fillStyle = '#5a4227'; c.fillRect(ox + 9, oy + 6, 3, 6);
  c.fillStyle = '#2f5b2c'; c.fillRect(ox + 5, oy + 1, 11, 7);
  c.fillStyle = '#3f7a36'; c.fillRect(ox + 7, oy, 7, 6);
  c.fillStyle = '#4d8b42'; c.fillRect(ox + 8, oy + 1, 4, 3);
}

function dGasstation(c, ox, oy) {
  const W = 80;
  c.fillStyle = 'rgba(20,30,20,0.16)'; c.fillRect(ox + 2, oy + 36, W - 4, 3);
  /* 바닥 */
  c.fillStyle = '#b8b4a8'; c.fillRect(ox + 2, oy + 28, W - 4, 11);
  c.fillStyle = '#a5a196'; c.fillRect(ox + 2, oy + 37, W - 4, 2);
  /* 캐노피 */
  c.fillStyle = '#f0ece0'; c.fillRect(ox + 1, oy + 2, W - 2, 8);
  c.fillStyle = '#c0392b'; c.fillRect(ox + 1, oy + 2, W - 2, 3);
  c.fillStyle = '#e8e4d8'; c.fillRect(ox + 1, oy + 8, W - 2, 2);
  c.fillStyle = '#8a9098'; c.fillRect(ox + 1, oy + 10, W - 2, 1);
  /* 기둥 */
  c.fillStyle = '#c8ccd2'; c.fillRect(ox + 6, oy + 10, 3, 18); c.fillRect(ox + 70, oy + 10, 3, 18);
  c.fillStyle = '#9aa0a8'; c.fillRect(ox + 8, oy + 10, 1, 18); c.fillRect(ox + 72, oy + 10, 1, 18);
  /* 주유기 2대 */
  [20, 40].forEach((x, i) => {
    c.fillStyle = '#8e959e'; c.fillRect(ox + x, oy + 15, 9, 15);
    c.fillStyle = '#c8ccd2'; c.fillRect(ox + x + 1, oy + 16, 7, 13);
    c.fillStyle = '#2a2e36'; c.fillRect(ox + x + 2, oy + 17, 5, 4);
    c.fillStyle = i ? '#4a9a5a' : '#d8a83a'; c.fillRect(ox + x + 2, oy + 17, 5, 1);
    c.fillStyle = '#3c4048'; c.fillRect(ox + x + 2, oy + 23, 4, 1);
    c.fillStyle = '#2a2e36'; c.fillRect(ox + x + 9, oy + 18, 1, 8);
    c.fillStyle = '#c0392b'; c.fillRect(ox + x - 2, oy + 19, 2, 5);
  });
  /* 가격 표지 */
  c.fillStyle = '#2a3340'; c.fillRect(ox + 56, oy + 14, 18, 14);
  c.fillStyle = '#f2c65c'; c.fillRect(ox + 58, oy + 16, 14, 2);
  c.fillStyle = '#8ae68a'; c.fillRect(ox + 58, oy + 20, 9, 2);
  c.fillStyle = '#8ac8e6'; c.fillRect(ox + 58, oy + 24, 11, 2);
}

function dGuardrail(c, ox, oy, p, map) {
  const isRoad = ch => ch === '=' || ch === '>';
  const below = tileAt(map, p.x, p.y + 1);
  const above = tileAt(map, p.x, p.y - 1);
  const atBottom = isRoad(below) || !isRoad(above);
  const y = atBottom ? oy + 12 : oy + 2;
  c.fillStyle = 'rgba(20,30,20,0.16)'; c.fillRect(ox + 1, y + 6, 18, 2);
  c.fillStyle = '#6a747e'; c.fillRect(ox + 2, y + 2, 2, 5); c.fillRect(ox + 15, y + 2, 2, 5);
  c.fillStyle = '#c0c8d0'; c.fillRect(ox + 2, y + 2, 1, 5); c.fillRect(ox + 15, y + 2, 1, 5);
  c.fillStyle = '#9aa4ae'; c.fillRect(ox, y, 20, 3);
  c.fillStyle = '#d8dee4'; c.fillRect(ox, y, 20, 1);
}

function dMilestone(c, ox, oy) {
  c.fillStyle = 'rgba(20,30,20,0.2)'; c.fillRect(ox + 4, oy + 18, 12, 2);
  c.fillStyle = '#8d887c'; c.fillRect(ox + 6, oy + 7, 8, 12);
  c.fillStyle = '#b0aa9c'; c.fillRect(ox + 6, oy + 7, 3, 12);
  c.fillStyle = '#2a3440'; c.fillRect(ox + 2, oy + 2, 16, 8);
  c.fillStyle = '#f2c65c'; c.fillRect(ox + 3, oy + 3, 14, 6);
  c.fillStyle = '#5a4410'; c.fillRect(ox + 5, oy + 4, 8, 1);
  c.fillRect(ox + 5, oy + 6, 6, 1);
  c.fillStyle = '#e8e2d0'; c.fillRect(ox + 7, oy + 12, 6, 1);
}

function dStartlight(c, ox, oy) {
  const t = G.t;
  c.fillStyle = 'rgba(20,30,20,0.2)'; c.fillRect(ox + 4, oy + 18, 12, 2);
  /* 기둥 */
  c.fillStyle = '#4a4d55'; c.fillRect(ox + 8, oy + 2, 4, 17);
  c.fillStyle = '#8a8e98'; c.fillRect(ox + 8, oy + 2, 1, 17);
  /* 세로 3구 신호등 */
  c.fillStyle = '#1e222a'; c.fillRect(ox + 3, oy - 14, 14, 21);
  c.fillStyle = '#2e343e'; c.fillRect(ox + 3, oy - 14, 14, 1);
  c.fillStyle = '#0f1216'; c.fillRect(ox + 4, oy - 13, 12, 19);
  const ph = Math.floor(t * 1.1) % 4;
  const cols = ['#e04a3a', '#e04a3a', '#e8c04a', '#5fd06a'];
  for (let i = 0; i < 3; i++) {
    const y = oy - 11 + i * 6;
    const on = (ph <= 1) ? i === 0 : (ph === 2 ? i === 1 : i === 2);
    c.fillStyle = on ? cols[ph] : '#1a1e24';
    c.fillRect(ox + 5, y, 10, 5);
    if (on) {
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(ox + 6, y + 1, 3, 2);
      c.globalAlpha = 0.3; c.fillRect(ox + 4, y - 1, 12, 7); c.globalAlpha = 1;
    }
  }
  c.fillStyle = '#4a5058'; c.fillRect(ox + 4, oy + 6, 12, 1);
}

function dCheckergate(c, ox, oy) {
  const W = 120;
  c.fillStyle = '#2e333c'; c.fillRect(ox + 2, oy - 18, 4, 38); c.fillRect(ox + W - 6, oy - 18, 4, 38);
  c.fillStyle = '#4a505a'; c.fillRect(ox + 2, oy - 18, 1, 38); c.fillRect(ox + W - 6, oy - 18, 1, 38);
  c.fillStyle = '#f2f0e8'; c.fillRect(ox + 4, oy - 18, W - 8, 12);
  const cols = Math.floor((W - 8) / 6);
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < cols; x++) {
      if ((x + y) % 2 === 0) { c.fillStyle = '#1c1f26'; c.fillRect(ox + 4 + x * 6, oy - 18 + y * 4, 6, 4); }
    }
  }
  c.fillStyle = '#c0392b'; c.fillRect(ox + 4, oy - 6, W - 8, 3);
}

function dGrandstand(c, ox, oy) {
  const W = 100;
  c.fillStyle = 'rgba(20,30,20,0.2)'; c.fillRect(ox + 2, oy + 16, W - 4, 3);
  c.fillStyle = '#9aa0a8'; c.fillRect(ox, oy + 6, W, 12);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i % 2 ? '#b6bcc4' : '#c8ced6';
    c.fillRect(ox, oy + 6 + i * 3, W, 2);
  }
  for (let i = 0; i < 46; i++) {
    const x = ox + 2 + (i * 13) % (W - 5);
    const y = oy + 7 + ((i * 7) % 4) * 3;
    c.fillStyle = ['#e05a4a', '#4a7fd0', '#e8c04a', '#5fbf7a', '#e8e2d8', '#b06fd0'][i % 6];
    c.fillRect(x, y, 2, 2);
  }
  c.fillStyle = '#5a6472'; c.fillRect(ox, oy, W, 6);
  c.fillStyle = '#7a8492'; c.fillRect(ox, oy, W, 2);
  c.fillStyle = '#3c4450'; c.fillRect(ox, oy + 5, W, 1);
  c.fillStyle = '#4a505a'; [8, 48, 88].forEach(x => c.fillRect(ox + x, oy + 6, 3, 12));
}

function dPitbox(c, ox, oy) {
  const W = 120;
  c.fillStyle = 'rgba(20,30,20,0.18)'; c.fillRect(ox + 2, oy + 17, W - 4, 3);
  c.fillStyle = '#3a4048'; c.fillRect(ox, oy + 2, W, 17);
  c.fillStyle = '#4c525c'; c.fillRect(ox, oy + 2, W, 2);
  c.fillStyle = '#252a32'; c.fillRect(ox, oy + 18, W, 2);
  for (let i = 0; i < 3; i++) {
    const x = ox + 4 + i * 38;
    c.fillStyle = '#1e2228'; c.fillRect(x, oy + 6, 32, 12);
    c.fillStyle = '#2e3440'; c.fillRect(x + 1, oy + 7, 30, 4);
    c.fillStyle = '#8a929c'; c.fillRect(x + 14, oy + 7, 4, 1);
    c.fillStyle = '#c8ced6'; c.fillRect(x + 2, oy + 16, 28, 1);
    c.fillStyle = '#c0392b'; c.fillRect(x + 33, oy + 9, 3, 9);
    c.fillStyle = '#e8c04a'; c.fillRect(x + 6, oy + 3, 8, 3);
  }
}

function dTirewall(c, ox, oy) {
  const tire = (x, y) => {
    c.fillStyle = '#1d1e22'; c.fillRect(ox + x, oy + y, 9, 7);
    c.fillStyle = '#2c2e34'; c.fillRect(ox + x + 1, oy + y + 1, 7, 5);
    c.fillStyle = '#141518'; c.fillRect(ox + x + 2, oy + y + 2, 5, 3);
    c.fillStyle = '#3a3d44'; c.fillRect(ox + x + 3, oy + y + 3, 3, 1);
  };
  tire(2, 11); tire(10, 11); tire(2, 5); tire(10, 5);
  c.fillStyle = '#c0392b'; c.fillRect(ox + 2, oy + 18, 17, 1);
  c.fillStyle = '#f0e6d0'; c.fillRect(ox + 2, oy + 17, 17, 1);
}

function dCliff(c, ox, oy) {
  const W = 60;
  c.fillStyle = 'rgba(20,20,16,0.22)'; c.fillRect(ox + 2, oy + 34, W - 4, 5);
  /* 뒤쪽 큰 바위 */
  c.fillStyle = '#7a7466';
  c.beginPath(); c.moveTo(ox + 2, oy + 38); c.lineTo(ox + 6, oy + 12); c.lineTo(ox + 16, oy + 4);
  c.lineTo(ox + 30, oy + 8); c.lineTo(ox + 40, oy + 2); c.lineTo(ox + 54, oy + 14);
  c.lineTo(ox + 58, oy + 38); c.closePath(); c.fill();
  /* 밝은 앞면 */
  c.fillStyle = '#a29c8c';
  c.beginPath(); c.moveTo(ox + 10, oy + 38); c.lineTo(ox + 14, oy + 14); c.lineTo(ox + 26, oy + 8);
  c.lineTo(ox + 34, oy + 12); c.lineTo(ox + 32, oy + 38); c.closePath(); c.fill();
  c.fillStyle = '#b8b19f';
  c.beginPath(); c.moveTo(ox + 14, oy + 14); c.lineTo(ox + 26, oy + 8); c.lineTo(ox + 24, oy + 20);
  c.lineTo(ox + 16, oy + 24); c.closePath(); c.fill();
  /* 그늘진 오른쪽 */
  c.fillStyle = '#6f6a5f';
  c.beginPath(); c.moveTo(ox + 34, oy + 12); c.lineTo(ox + 40, oy + 2); c.lineTo(ox + 54, oy + 14);
  c.lineTo(ox + 58, oy + 38); c.lineTo(ox + 34, oy + 38); c.closePath(); c.fill();
  /* 균열과 풀 */
  c.fillStyle = '#5a564d';
  c.fillRect(ox + 20, oy + 18, 1, 12); c.fillRect(ox + 21, oy + 26, 4, 1);
  c.fillRect(ox + 44, oy + 16, 1, 10);
  c.fillStyle = '#6a8a4a'; c.fillRect(ox + 6, oy + 30, 3, 5); c.fillRect(ox + 38, oy + 28, 4, 4);
  c.fillStyle = '#7f9c58'; c.fillRect(ox + 7, oy + 29, 2, 2);
}

function dCactus(c, ox, oy) {
  c.fillStyle = 'rgba(20,30,20,0.2)'; c.fillRect(ox + 4, oy + 18, 12, 2);
  c.fillStyle = '#2f6b3a'; c.fillRect(ox + 8, oy + 3, 5, 15);
  c.fillStyle = '#3f8a4a'; c.fillRect(ox + 8, oy + 3, 2, 15);
  c.fillStyle = '#2f6b3a'; c.fillRect(ox + 4, oy + 8, 4, 2); c.fillRect(ox + 4, oy + 6, 2, 5);
  c.fillStyle = '#2f6b3a'; c.fillRect(ox + 13, oy + 10, 4, 2); c.fillRect(ox + 15, oy + 7, 2, 5);
  c.fillStyle = '#88b878'; c.fillRect(ox + 6, oy + 6, 1, 2); c.fillRect(ox + 9, oy + 5, 1, 2);
  c.fillRect(ox + 16, oy + 8, 1, 2); c.fillRect(ox + 9, oy + 12, 1, 2);
  c.fillStyle = '#e07a9a'; c.fillRect(ox + 10, oy + 2, 2, 2);
}

function dShrub(c, ox, oy) {
  c.fillStyle = 'rgba(20,30,20,0.18)'; c.fillRect(ox + 3, oy + 17, 14, 2);
  c.fillStyle = '#2f5a24'; c.fillRect(ox + 3, oy + 9, 14, 8);
  c.fillStyle = '#3f7a30'; c.fillRect(ox + 2, oy + 6, 16, 7);
  c.fillStyle = '#4d8b3c'; c.fillRect(ox + 5, oy + 4, 10, 6);
  c.fillStyle = '#5fa04a'; c.fillRect(ox + 7, oy + 5, 5, 3);
  c.fillStyle = '#c0392b'; c.fillRect(ox + 6, oy + 9, 2, 2); c.fillRect(ox + 14, oy + 11, 2, 2);
  c.fillStyle = '#8a6a44'; c.fillRect(ox + 9, oy + 16, 2, 3);
}

function dLogbridge(c, ox, oy) {
  const W = 80;
  c.fillStyle = 'rgba(40,30,20,0.18)'; c.fillRect(ox, oy + 15, W, 4);
  c.fillStyle = '#7a5a36'; c.fillRect(ox, oy + 6, W, 11);
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? '#8a6a42' : '#9a7850';
    c.fillRect(ox + i * 10, oy + 6, 9, 11);
    c.fillStyle = 'rgba(60,40,20,0.35)'; c.fillRect(ox + i * 10 + 8, oy + 6, 1, 11);
  }
  c.fillStyle = '#6a4a2a'; c.fillRect(ox, oy + 4, W, 2); c.fillRect(ox, oy + 17, W, 2);
  c.fillStyle = '#c9b48c'; c.fillRect(ox + 4, oy + 4, 4, 1); c.fillRect(ox + 40, oy + 17, 6, 1);
  c.fillStyle = '#4a3520';
  [2, 26, 54, 76].forEach(x => c.fillRect(ox + x, oy + 2, 2, 5));
  [2, 26, 54, 76].forEach(x => c.fillRect(ox + x, oy + 16, 2, 5));
}

function dFlag(c, ox, oy) {
  const t = G.t;
  c.fillStyle = 'rgba(20,30,20,0.18)'; c.fillRect(ox + 5, oy + 18, 10, 2);
  c.fillStyle = '#8d8a80'; c.fillRect(ox + 5, oy + 2, 2, 17);
  c.fillStyle = '#b8b4a8'; c.fillRect(ox + 5, oy + 2, 1, 17);
  const w = 10 + Math.sin(t * 4) * 1.5;
  c.fillStyle = '#d8552f';
  c.beginPath();
  c.moveTo(ox + 7, oy + 3);
  c.lineTo(ox + 7 + w, oy + 5 + Math.sin(t * 4) * 1);
  c.lineTo(ox + 7 + w - 2, oy + 10 + Math.sin(t * 4 + 1) * 1);
  c.lineTo(ox + 7, oy + 9);
  c.closePath(); c.fill();
  c.fillStyle = '#f0e6d0'; c.fillRect(ox + 9, oy + 5, 4, 3);
}

function dTrophy(c, ox, oy) {
  const t = G.t;
  c.fillStyle = 'rgba(20,20,16,0.22)'; c.fillRect(ox + 2, oy + 18, 36, 3);
  /* 석상 발판 */
  c.fillStyle = '#6f6c63'; c.fillRect(ox + 5, oy + 14, 30, 5);
  c.fillStyle = '#8a877c'; c.fillRect(ox + 5, oy + 14, 30, 2);
  c.fillStyle = '#9a968a'; c.fillRect(ox + 10, oy + 10, 20, 5);
  c.fillStyle = '#b8b4a8'; c.fillRect(ox + 10, oy + 10, 20, 1);
  /* 트로피 손잡이 */
  c.fillStyle = '#c99a2e'; c.fillRect(ox + 11, oy + 3, 2, 5); c.fillRect(ox + 27, oy + 3, 2, 5);
  c.fillStyle = '#e9c45c'; c.fillRect(ox + 10, oy + 4, 1, 3); c.fillRect(ox + 29, oy + 4, 1, 3);
  /* 컵 */
  c.fillStyle = '#c99a2e'; c.fillRect(ox + 13, oy + 1, 14, 7);
  c.fillStyle = '#f5d76e'; c.fillRect(ox + 14, oy + 1, 4, 6);
  c.fillStyle = '#a9822a'; c.fillRect(ox + 13, oy + 6, 14, 2);
  c.fillStyle = '#8a6a10'; c.fillRect(ox + 15, oy + 3, 10, 1);
  /* 목과 받침 */
  c.fillStyle = '#c99a2e'; c.fillRect(ox + 18, oy + 8, 4, 2);
  c.fillStyle = '#a9822a'; c.fillRect(ox + 15, oy + 9, 10, 1);
  /* 반짝임 */
  const s = (Math.sin(t * 3) + 1) / 2;
  c.fillStyle = `rgba(255,246,200,${0.35 + s * 0.65})`;
  c.fillRect(ox + 12, oy - 2, 1, 3); c.fillRect(ox + 28, oy, 2, 1); c.fillRect(ox + 20, oy - 3, 2, 2);
}

function dSpotlight(c, ox, oy) {
  const t = G.t;
  const cx = ox + 10;
  /* 밑에서 올라오는 빛과 바닥 웅덩이 */
  const a = 0.16 + 0.06 * Math.sin(t * 2);
  c.fillStyle = `rgba(255,240,180,${a * 0.8})`;
  c.beginPath(); c.ellipse(cx, oy + 16, 13, 4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = `rgba(255,240,180,${a})`;
  c.beginPath();
  c.moveTo(cx - 3, oy + 4);
  c.lineTo(cx - 16, oy - 24);
  c.lineTo(cx + 16, oy - 24);
  c.lineTo(cx + 3, oy + 4);
  c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,252,225,0.28)';
  c.beginPath();
  c.moveTo(cx - 1, oy + 4);
  c.lineTo(cx - 6, oy - 24);
  c.lineTo(cx + 6, oy - 24);
  c.lineTo(cx + 1, oy + 4);
  c.closePath(); c.fill();
  /* 기둥·등 */
  c.fillStyle = 'rgba(20,20,16,0.2)'; c.fillRect(ox + 5, oy + 18, 10, 2);
  c.fillStyle = '#5a5f68'; c.fillRect(ox + 8, oy + 6, 4, 12);
  c.fillStyle = '#8a9098'; c.fillRect(ox + 8, oy + 6, 1, 12);
  c.fillStyle = '#2a2e36'; c.fillRect(ox + 5, oy + 1, 10, 6);
  c.fillStyle = '#ffe89a'; c.fillRect(ox + 6, oy + 3, 8, 3);
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(ox + 7, oy + 3, 3, 1);
  c.fillStyle = '#4a5058'; c.fillRect(ox + 5, oy + 6, 10, 1);
}

function dBanner(c, ox, oy) {
  const t = G.t;
  const sw = Math.sin(t * 1.6) * 1.5;
  /* 매단 줄 */
  c.fillStyle = '#3a2e52'; c.fillRect(ox + 3, oy - 6, 2, 8); c.fillRect(ox + 15, oy - 6, 2, 8);
  c.fillStyle = '#4a3a6a'; c.fillRect(ox + 2, oy + 1, 16, 19);
  c.fillStyle = '#6a4f96'; c.fillRect(ox + 3, oy + 2, 14, 16);
  c.fillStyle = '#e9c45c'; c.fillRect(ox + 3, oy + 2, 14, 1);
  c.fillStyle = '#8a6cbe'; c.fillRect(ox + 4, oy + 3, 2, 15);
  c.fillStyle = '#f5d76e'; c.fillRect(ox + 9 + sw, oy + 6, 4, 6);
  c.fillStyle = '#fff2b8'; c.fillRect(ox + 10 + sw, oy + 7, 2, 2);
  c.fillStyle = '#c99a2e'; c.fillRect(ox + 7 + sw, oy + 12, 8, 2);
  c.fillStyle = '#e9c45c'; c.fillRect(ox + 5, oy + 16, 10, 2);
  c.fillStyle = '#4a3a6a';
  c.beginPath();
  c.moveTo(ox + 2, oy + 20); c.lineTo(ox + 18, oy + 20);
  c.lineTo(ox + 15, oy + 22); c.lineTo(ox + 5, oy + 22);
  c.closePath(); c.fill();
}

/* ---------------- 해안 지구 신규 소품: 등대 · 파라솔 · 나룻배 ---------------- */
function dLighthouse(c, ox, oy) {
  const t = G.t;
  /* 그림자 · 돌 기단 */
  c.fillStyle = 'rgba(20,26,30,0.20)';
  c.fillRect(ox + 4, oy + 55, 32, 4);
  c.fillStyle = '#7c8078'; c.fillRect(ox + 6, oy + 50, 28, 7);
  c.fillStyle = '#a9aea4'; c.fillRect(ox + 6, oy + 50, 28, 2);
  c.fillStyle = '#5c6058'; c.fillRect(ox + 17, oy + 53, 6, 4);
  /* 탑 몸통 — 위가 좁은 사다리꼴, 빨강·흰색 줄무늬 */
  for (let y = 0; y < 36; y++) {
    const w = Math.round(14 + y * 0.34);
    const x = ox + 20 - Math.round(w / 2);
    const band = Math.floor((y + 2) / 7) % 2;
    c.fillStyle = band ? '#d8433a' : '#f4f1e8';
    c.fillRect(x, oy + 15 + y, w, 1);
    if (y % 7 === 0) { c.fillStyle = 'rgba(0,0,0,0.10)'; c.fillRect(x, oy + 15 + y, w, 1); }
  }
  c.fillStyle = '#2a3440'; c.fillRect(ox + 18, oy + 28, 4, 5);
  /* 발코니 · 등탑 */
  c.fillStyle = '#3a4148'; c.fillRect(ox + 11, oy + 14, 18, 2);
  c.fillStyle = '#2a2e36'; c.fillRect(ox + 13, oy + 6, 14, 9);
  c.fillStyle = '#ffe89a'; c.fillRect(ox + 15, oy + 8, 10, 5);
  c.fillStyle = '#fff6c8'; c.fillRect(ox + 17, oy + 9, 3, 2);
  /* 돔 지붕 */
  c.fillStyle = '#c0392b';
  c.beginPath();
  c.moveTo(ox + 12, oy + 6); c.lineTo(ox + 20, oy - 1); c.lineTo(ox + 28, oy + 6);
  c.closePath(); c.fill();
  c.fillStyle = '#e9c45c'; c.fillRect(ox + 19, oy - 4, 2, 4);
  /* 좌우로 퍼지는 불빛 */
  const a = 0.16 + 0.10 * Math.sin(t * 1.7);
  c.fillStyle = `rgba(255,236,150,${a})`;
  c.beginPath(); c.moveTo(ox + 20, oy + 10); c.lineTo(ox - 26, oy + 2); c.lineTo(ox - 26, oy + 18); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(ox + 20, oy + 10); c.lineTo(ox + 66, oy + 2); c.lineTo(ox + 66, oy + 18); c.closePath(); c.fill();
}

function dParasol(c, ox, oy) {
  const t = G.t;
  c.fillStyle = 'rgba(20,30,30,0.18)';
  c.beginPath(); c.ellipse(ox + 10, oy + 17, 9, 3, 0, 0, Math.PI * 2); c.fill();
  /* 돗자리 */
  c.fillStyle = '#4f8fa0'; c.fillRect(ox + 11, oy + 14, 8, 4);
  c.fillStyle = '#e8e2cc'; c.fillRect(ox + 12, oy + 15, 6, 1);
  /* 기둥 */
  c.fillStyle = '#8a8a84'; c.fillRect(ox + 9, oy + 5, 2, 12);
  /* 우산 — 부채꼴 줄무늬 */
  const cols = ['#e0503a', '#f6eed8', '#e0503a', '#f6eed8', '#e0503a'];
  for (let i = 0; i < 5; i++) {
    const a0 = Math.PI + (i / 5) * Math.PI, a1 = Math.PI + ((i + 1) / 5) * Math.PI;
    c.fillStyle = cols[i];
    c.beginPath(); c.moveTo(ox + 10, oy + 6);
    c.lineTo(ox + 10 + Math.cos(a0) * 12, oy + 6 + Math.sin(a0) * 8);
    c.lineTo(ox + 10 + Math.cos(a1) * 12, oy + 6 + Math.sin(a1) * 8);
    c.closePath(); c.fill();
  }
  c.fillStyle = '#f5d76e'; c.fillRect(ox + 9, oy + 3, 2, 2);
  const sway = Math.sin(t * 2.2) * 1.5;
  c.fillStyle = '#f6eed8'; c.fillRect(ox + 4 + sway, oy + 7, 2, 1);
}

function dBoat(c, ox, oy) {
  const t = G.t;
  const bob = Math.sin(t * 1.5 + ox * 0.01) * 1.2;
  const y = oy + bob;
  c.fillStyle = 'rgba(20,40,60,0.25)';
  c.beginPath(); c.ellipse(ox + 20, oy + 16, 18, 4, 0, 0, Math.PI * 2); c.fill();
  /* 선체 */
  c.fillStyle = '#8a5a34';
  c.beginPath();
  c.moveTo(ox + 2, y + 8); c.lineTo(ox + 38, y + 8); c.lineTo(ox + 32, y + 15); c.lineTo(ox + 8, y + 15);
  c.closePath(); c.fill();
  c.fillStyle = '#b07a4a'; c.fillRect(ox + 3, y + 8, 34, 2);
  c.fillStyle = '#5a3a20'; c.fillRect(ox + 8, y + 13, 24, 2);
  /* 선실 */
  c.fillStyle = '#e8e2cc'; c.fillRect(ox + 24, y + 2, 9, 6);
  c.fillStyle = '#3a4a56'; c.fillRect(ox + 26, y + 4, 3, 2);
  c.fillStyle = '#c0392b'; c.fillRect(ox + 23, y + 1, 11, 2);
  /* 돛대와 깃발 */
  c.fillStyle = '#4a4a44'; c.fillRect(ox + 12, y - 2, 2, 11);
  const sway = Math.sin(t * 3) * 1;
  c.fillStyle = '#f5d76e';
  c.beginPath(); c.moveTo(ox + 14, y + 1); c.lineTo(ox + 20 + sway, y + 3); c.lineTo(ox + 14, y + 5); c.closePath(); c.fill();
  /* 물결 */
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.fillRect(ox + 1, y + 16, 8, 1); c.fillRect(ox + 22, y + 17, 10, 1);
}

/* ---------------- 월드 지구 신규 소품: 카지노 · 성 · 네온 · 야자수 ---------------- */
function dCasino(c, ox, oy) {
  const t = G.t;
  c.fillStyle = 'rgba(20,20,24,0.22)'; c.fillRect(ox + 3, oy + 55, 74, 4);
  /* 본관 */
  c.fillStyle = '#e6d8b4'; c.fillRect(ox + 2, oy + 20, 76, 36);
  c.fillStyle = '#f2e8c8'; c.fillRect(ox + 2, oy + 20, 76, 3);
  c.fillStyle = '#c8b488'; c.fillRect(ox + 2, oy + 52, 76, 4);
  /* 지붕 층 */
  c.fillStyle = '#7a3a2a'; c.fillRect(ox + 6, oy + 14, 68, 6);
  c.fillStyle = '#9a5a3c'; c.fillRect(ox + 6, oy + 14, 68, 2);
  /* 중앙 돔 */
  c.fillStyle = '#d8b060';
  c.beginPath(); c.ellipse(ox + 40, oy + 13, 13, 8, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#f2d47a';
  c.beginPath(); c.ellipse(ox + 36, oy + 10, 4, 3, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#7a5a20'; c.fillRect(ox + 39, oy + 2, 2, 6);
  /* 기둥과 창 */
  for (let i = 0; i < 6; i++) {
    const x = ox + 8 + i * 11;
    c.fillStyle = '#b8a478'; c.fillRect(x, oy + 26, 5, 22);
    c.fillStyle = '#f6e8b8'; c.fillRect(x + 1, oy + 27, 3, 20);
    if (i !== 2 && i !== 3) { c.fillStyle = '#8a7a58'; c.fillRect(x, oy + 38, 5, 1); }
  }
  /* 정문 */
  c.fillStyle = '#5a3a2a'; c.fillRect(ox + 33, oy + 38, 14, 18);
  c.fillStyle = '#2a1e18'; c.fillRect(ox + 35, oy + 41, 10, 15);
  c.fillStyle = '#d8b060'; c.fillRect(ox + 33, oy + 36, 14, 3);
  /* CASINO 간판 */
  c.fillStyle = '#3a2a20'; c.fillRect(ox + 24, oy + 15, 32, 7);
  for (let i = 0; i < 6; i++) {
    c.fillStyle = (Math.sin(t * 3 + i) > -0.4) ? '#ffd45e' : '#a9822a';
    c.fillRect(ox + 26 + i * 5, oy + 17, 3, 3);
  }
}

function dCastle(c, ox, oy) {
  const t = G.t;
  /* 그림자 */
  c.fillStyle = 'rgba(20,24,20,0.22)'; c.fillRect(ox + 4, oy + 54, 52, 4);
  /* 성벽 */
  c.fillStyle = '#8a8a82'; c.fillRect(ox + 4, oy + 30, 52, 26);
  c.fillStyle = '#a8a89e'; c.fillRect(ox + 4, oy + 30, 52, 2);
  c.fillStyle = '#6c6c64'; c.fillRect(ox + 4, oy + 51, 52, 2);
  for (let i = 0; i < 9; i++) c.fillRect(ox + 4 + i * 6, oy + 26, 4, 4);
  /* 탑 */
  c.fillStyle = '#9a9a90'; c.fillRect(ox + 22, oy + 7, 16, 30);
  c.fillStyle = '#b8b8ae'; c.fillRect(ox + 22, oy + 7, 16, 2);
  c.fillStyle = '#7a7a72'; c.fillRect(ox + 34, oy + 9, 4, 28);
  for (let i = 0; i < 4; i++) c.fillRect(ox + 20 + i * 5, oy + 3, 4, 5);
  /* 창문 · 문 */
  c.fillStyle = '#2a2c28'; c.fillRect(ox + 27, oy + 16, 4, 6);
  c.fillRect(ox + 14, oy + 38, 6, 10);
  /* 깃발 */
  c.fillStyle = '#4a4a44'; c.fillRect(ox + 39, oy - 2, 2, 8);
  const w = 6 + Math.sin(t * 4) * 1.2;
  c.fillStyle = '#c0392b';
  c.beginPath(); c.moveTo(ox + 41, oy - 1); c.lineTo(ox + 41 + w, oy + 1); c.lineTo(ox + 41, oy + 4); c.closePath(); c.fill();
}

function dNeon(c, ox, oy, p) {
  const t = G.t;
  const col = (p && p.c) || '#ff4fa0';
  const col2 = (p && p.c2) || '#4fe8ff';
  const fl = 0.7 + 0.3 * Math.abs(Math.sin(t * 5 + ox * 0.07));
  /* 기둥 */
  c.fillStyle = '#2a2c36'; c.fillRect(ox + 27, oy + 27, 3, 13);
  c.fillStyle = 'rgba(10,10,18,0.35)'; c.fillRect(ox + 24, oy + 39, 10, 2);
  /* 판 */
  c.fillStyle = '#14141c'; c.fillRect(ox + 2, oy + 1, 36, 27);
  c.fillStyle = '#26283a'; c.fillRect(ox + 4, oy + 3, 32, 23);
  c.globalAlpha = fl;
  /* 네온 테두리 */
  c.fillStyle = col;
  c.fillRect(ox + 2, oy + 1, 36, 2); c.fillRect(ox + 2, oy + 26, 36, 2);
  c.fillRect(ox + 2, oy + 1, 2, 27); c.fillRect(ox + 36, oy + 1, 2, 27);
  /* 글자 대신 불빛 막대 */
  c.fillStyle = col2;
  c.fillRect(ox + 8, oy + 7, 24, 4);
  c.fillRect(ox + 8, oy + 14, 14, 3);
  c.fillRect(ox + 25, oy + 14, 7, 3);
  c.fillStyle = '#fff6c8';
  c.fillRect(ox + 8, oy + 21, 18, 2);
  c.globalAlpha = 1;
}

function dPalm(c, ox, oy) {
  const t = G.t;
  const sway = Math.sin(t * 1.4 + ox * 0.03) * 1.5;
  c.fillStyle = 'rgba(20,30,20,0.18)';
  c.beginPath(); c.ellipse(ox + 10, oy + 37, 8, 3, 0, 0, Math.PI * 2); c.fill();
  /* 줄기 */
  for (let i = 0; i < 22; i++) {
    const x = ox + 9 + Math.round(sway * (i / 22));
    c.fillStyle = (i % 5 === 0) ? '#6a4e30' : '#8a6a44';
    c.fillRect(x, oy + 16 + i, 3, 1);
  }
  /* 잎 — 왕관에서 뻗어 나가는 6장 */
  const cx = ox + 10 + sway, cy = oy + 15;
  const leaf = (dx, dy, col) => {
    c.fillStyle = col;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + dx, cy + dy);
    c.lineTo(cx + dx * 0.35, cy + dy * 0.35 + 3); c.closePath(); c.fill();
  };
  leaf(-11, -2, '#2f6b3a'); leaf(11, -2, '#2f6b3a');
  leaf(-9, 6, '#3f8a4a'); leaf(9, 6, '#3f8a4a');
  leaf(-3, -9, '#4fa05a'); leaf(4, -9, '#4fa05a');
}

const DECO_DRAW = {
  fountain: dFountain, showroom: dShowroom, bench: dBench, restbench: dBench,
  mailbox: dMailbox, planter: dPlanter, gasstation: dGasstation,
  guardrail: dGuardrail, milestone: dMilestone, startlight: dStartlight,
  checkergate: dCheckergate, grandstand: dGrandstand, pitbox: dPitbox,
  tirewall: dTirewall, cliff: dCliff, cactus: dCactus, shrub: dShrub,
  logbridge: dLogbridge, flag: dFlag, trophy: dTrophy, spotlight: dSpotlight,
  banner: dBanner, lighthouse: dLighthouse, parasol: dParasol, boat: dBoat,
  casino: dCasino, castle: dCastle, neon: dNeon, palm: dPalm,
};

function drawDecoLayer(layer) {
  const map = mapOf();
  const list = map.deco || [];
  if (!list.length) return;
  const vx0 = Math.floor(G.cam.x / T) - 2, vx1 = Math.ceil((G.cam.x + SCREEN_W) / T) + 2;
  const vy0 = Math.floor(G.cam.y / T) - 3, vy1 = Math.ceil((G.cam.y + SCREEN_H) / T) + 3;
  for (const p of list) {
    const isTop = !!DECO_TOP[p.t];
    if (layer === 'top' ? !isTop : isTop) continue;
    const s = decoSize(p);
    if (p.x + s[0] < vx0 || p.x > vx1 || p.y + s[1] < vy0 || p.y > vy1) continue;
    const fn = DECO_DRAW[p.t];
    if (fn) fn(ctx, p.x * T, p.y * T, p, map);
  }
}

/* ---------------- 전설의 카 심볼 ---------------- */
function drawLegendSymbol(x, y, id) {
  const m = CARS_BY_ID[id];
  if (!m) return;
  const t = G.t;
  const cx = x + 10, cy = y + 10;
  for (let i = 0; i < 3; i++) {
    const k = ((t * 0.7 + i / 3) % 1);
    ctx.strokeStyle = `rgba(245,215,110,${0.6 * (1 - k)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 6 + k * 15, 3 + k * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(245,215,110,0.18)';
  ctx.beginPath(); ctx.arc(cx, cy + 3, 12 + Math.sin(t * 3) * 1.5, 0, Math.PI * 2); ctx.fill();
  drawCarFit(ctx, m, x - 7, y - 7, 34, 21, false);
  for (let i = 0; i < 8; i++) {
    const a = t * 1.3 + i * 0.8;
    const rx = cx + Math.cos(a) * 13;
    const ry = cy + Math.sin(a * 1.4) * 7 - 3;
    const s = (Math.sin(t * 6 + i) + 1) / 2;
    ctx.fillStyle = `rgba(255,246,200,${0.3 + s * 0.7})`;
    const sz = s > 0.72 ? 2 : 1;
    ctx.fillRect(Math.round(rx), Math.round(ry), sz, sz);
  }
}

/* ---------------- 숨은 포인트(반짝임) ---------------- */
function drawSecretSparkle(x, y) {
  const t = G.t;
  const cx = x + 10, cy = y + 10;
  const s = (Math.sin(t * 4) + 1) / 2;
  ctx.fillStyle = `rgba(255,240,170,${0.25 + s * 0.35})`;
  ctx.beginPath(); ctx.arc(cx, cy, 6 + s * 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6c8';
  ctx.fillRect(cx - 1, cy - 5, 2, 10);
  ctx.fillRect(cx - 5, cy - 1, 10, 2);
  ctx.fillStyle = `rgba(255,255,255,${0.5 + s * 0.5})`;
  ctx.fillRect(cx - 1, cy - 3, 1, 3);
  ctx.fillRect(cx + 2, cy + 1, 1, 2);
}

/* ---------------- 이스터에그 표식 ---------------- */
function drawEggMarker(x, y) {
  const t = G.t;
  const cx = x + 10, cy = y + 10;
  ctx.fillStyle = 'rgba(20,26,30,0.25)';
  ctx.fillRect(cx - 5, cy + 5, 11, 2);
  ctx.fillStyle = '#e8e0c8';
  ctx.fillRect(cx - 5, cy - 6, 11, 11);
  ctx.fillStyle = '#c8c0a6';
  ctx.fillRect(cx - 5, cy - 6, 11, 2);
  ctx.fillStyle = '#6a6270';
  for (let i = 0; i < 3; i++) ctx.fillRect(cx - 3, cy - 2 + i * 3, 7, 1);
  if (Math.sin(t * 3) > 0.4) {
    ctx.fillStyle = '#f2c65c';
    ctx.fillRect(cx + 5, cy - 8, 2, 2);
  }
}
