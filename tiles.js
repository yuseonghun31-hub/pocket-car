/* =========================================================
   POCKET CAR — tiles.js  (v8)
   필드 타일 아트 전면 재작업 — 지면 결, 도로 노면/연석, 물가,
   건물 창호·지붕, 나무 수관(2패스), 그림자와 빛 번짐
   ========================================================= */

const TPX = 20;

/* 타일 좌표 기반 결정적 난수 — 같은 타일은 항상 같은 무늬 */
function thash(x, y, s) {
  let n = Math.imul(x + 41, 73856093) ^ Math.imul(y + 97, 19349663) ^ Math.imul((s | 0) + 7, 83492791);
  n ^= n >>> 13;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/* ---------------- 지면 ---------------- */

/* 부드러운 얼룩 — 계단식 타원으로 그려 픽셀 아트의 결을 유지한다 */
function blob(F, cx, cy, rx, ry, col) {
  for (let j = -ry; j <= ry; j++) {
    const t = 1 - (j * j) / (ry * ry || 1);
    const w = Math.round(rx * Math.sqrt(Math.max(0, t)));
    F(cx - w, cy + j, w * 2 + 1, 1, col);
  }
}


function pGrass(F, tx, ty) {
  const v = thash(tx, ty, 1);
  const m = thash(tx, ty, 2);
  F(0, 0, 20, 20, '#79ac52');
  /* 부드러운 얼룩 — 타일 경계가 드러나지 않게 타일 안쪽에만 */
  if (m > 0.5) blob(F, 5 + ((m * 7) | 0), 4 + ((m * 9) % 10 | 0), 4, 3, 'rgba(255,255,235,0.07)');
  else blob(F, 6 + ((m * 8) | 0), 10 + ((m * 5) % 6 | 0), 4, 2, 'rgba(24,64,14,0.07)');
  if (v > 0.62) blob(F, 13, 14, 3, 2, 'rgba(24,64,14,0.05)');

  /* 풀잎 무더기 2~3개 */
  const blades = (bx, by) => {
    F(bx, by + 1, 1, 4, '#4f7d33');
    F(bx + 1, by, 1, 5, '#8fbe61');
    F(bx + 2, by + 1, 1, 4, '#5e8e3d');
  };
  blades(3 + ((v * 6) | 0), 4 + ((v * 9) % 4 | 0));
  blades(10 + ((m * 6) | 0), 10 + ((m * 7) % 5 | 0));
  if (v > 0.4) blades(5 + ((m * 9) | 0), 14);
  if (m > 0.8) F(15, 5, 1, 3, '#3f6a2a');

  /* 꽃 · 조약돌 */
  if (v > 0.9) {
    F(6, 8, 1, 1, '#f4ecc0'); F(5, 9, 1, 1, '#f4ecc0');
    F(7, 9, 1, 1, '#f4ecc0'); F(6, 10, 1, 1, '#e2c86a');
  } else if (v > 0.84) {
    F(13, 6, 1, 1, '#f2c8dc'); F(12, 7, 1, 1, '#f2c8dc'); F(14, 7, 1, 1, '#f2c8dc');
  } else if (v < 0.07) {
    F(9, 15, 2, 1, '#9cae84'); F(9, 16, 1, 1, '#7f9270');
  }
  if (m < 0.1) { F(4, 16, 4, 2, 'rgba(112,88,54,0.14)'); }
}

/* 야생 자동차 출현 수풀(,) — 일반 풀밭/흙과 한눈에 구분되는 진한 풀숲 */
function pTallGrass(F, tx, ty, dirt) {
  if (dirt) pDirt(F, tx, ty); else pGrass(F, tx, ty);
  const v = thash(tx, ty, 31);
  const base = dirt ? '#586628' : '#3a6e26';
  const mid  = dirt ? '#748735' : '#4f8c33';
  const hi   = dirt ? '#97ab48' : '#77b849';
  const sh   = dirt ? '#3c461a' : '#264d18';
  F(0, 0, 20, 20, dirt ? 'rgba(60,70,26,0.28)' : 'rgba(38,77,24,0.24)');

  /* 빽빽한 키 큰 풀포기 4덩어리 */
  const clump = (cx, cy) => {
    F(cx - 3, cy + 2, 7, 2, sh);
    F(cx - 3, cy,     7, 2, base);
    F(cx - 2, cy - 2, 5, 2, mid);
    F(cx - 1, cy - 3, 2, 2, hi);
    F(cx + 1, cy - 2, 2, 2, hi);
    F(cx - 3, cy - 1, 1, 2, mid);
    F(cx + 3, cy - 1, 1, 2, mid);
  };
  clump(5 + ((v * 2) | 0), 6);
  clump(14 - ((v * 2) | 0), 7);
  clump(6, 15);
  clump(14, 15 - ((v * 2) | 0));
}

function pDirt(F, tx, ty) {
  const v = thash(tx, ty, 11);
  const m = thash(tx, ty, 12);
  F(0, 0, 20, 20, '#b2955f');
  /* 부드러운 모래 결 — 계단식 얼룩 */
  if (m > 0.5) blob(F, 5 + ((m * 8) | 0), 4 + ((m * 8) % 9 | 0), 5, 3, 'rgba(238,220,178,0.16)');
  else blob(F, 6 + ((m * 7) | 0), 11 + ((m * 5) % 5 | 0), 5, 2, 'rgba(112,88,50,0.14)');
  if (v > 0.66) blob(F, 14, 13, 3, 2, 'rgba(238,220,178,0.12)');
  /* 알갱이 */
  for (let i = 0; i < 10; i++) {
    const x = (thash(tx, ty, 20 + i) * 18) | 0;
    const y = (thash(tx, ty, 40 + i) * 18) | 0;
    F(x, y, 1, 1, i % 3 === 0 ? 'rgba(238,220,178,0.5)' : 'rgba(104,82,48,0.38)');
  }
  /* 짧은 바퀴 자국 — 이따금만 */
  if (v > 0.86) {
    F(2 + ((v * 6) | 0), 7, 12, 2, 'rgba(100,78,44,0.14)');
    F(4 + ((v * 8) | 0), 7, 9, 1, 'rgba(238,220,178,0.16)');
  } else if (v < 0.12) {
    F(5 + ((v * 60) | 0), 4, 1, 6, 'rgba(96,74,42,0.22)');
    F(8, 12, 4, 1, 'rgba(96,74,42,0.16)');
  }
  /* 자갈 · 돌멩이 */
  if (v > 0.62) {
    F(13, 4, 3, 2, '#a2917a'); F(13, 4, 2, 1, '#d2c5ac'); F(13, 5, 3, 1, '#8a7a62');
    F(6, 15, 2, 1, '#9c8b72'); F(6, 15, 1, 1, '#cfc2a8');
  } else if (v < 0.3) {
    F(4, 11, 2, 2, '#a2917a'); F(4, 11, 1, 1, '#d8ccb4'); F(15, 15, 2, 1, '#8f7d62');
  }
  /* 마른 풀 */
  if (m > 0.68) {
    F(4, 11, 1, 5, '#8f8a4a'); F(5, 12, 1, 4, '#a8a05c'); F(6, 13, 1, 3, '#8f8a4a');
    F(7, 15, 1, 2, '#9c9452'); F(15, 3, 1, 4, '#8f8a4a'); F(16, 4, 1, 3, '#a8a05c');
  } else if (m < 0.22) {
    F(14, 10, 1, 4, '#7f7a44'); F(15, 12, 1, 2, '#96905c');
    F(11, 16, 2, 1, '#8f8a4a');
  }
  if (m > 0.9) { F(9, 5, 1, 1, '#d8b0c0'); F(10, 6, 1, 1, '#c89aa8'); }
}

function pWater(F, tx, ty, at) {
  const v = thash(tx, ty, 21);
  const wet = (dx, dy) => at(dx, dy) === 'w';
  const inner = wet(-1, 0) && wet(1, 0) && wet(0, -1) && wet(0, 1);
  F(0, 0, 20, 20, inner ? '#2f6385' : '#265a7c');
  if (inner) {
    F(2, 3, 16, 14, '#356e8f');
    F(4, 6, 12, 9, '#3b7899');
  }
  /* 물결 줄 — 잔잔한 호수 느낌 */
  const rows = [[4, 5, '#4a86a8'], [8, 7, '#417e9f'], [13, 6, '#4a86a8'], [17, 4, '#2a5a79']];
  rows.forEach(([y, len, col], i) => {
    const x0 = 1 + (((v * 13 + i * 5) | 0) % (19 - len));
    F(x0, y, len, 1, col);
    if (i === 0) F(x0 + 2, y - 1, 2, 1, '#79b0c8');
  });
  /* 물가 — 모래 · 거품 */
  if (!wet(0, -1)) { F(0, 0, 20, 1, '#8a6f45'); F(0, 1, 20, 1, '#a8905c'); F(0, 2, 20, 1, '#7fb0c8'); F(2 + ((v * 5) | 0), 2, 4, 1, '#dff2fb'); }
  if (!wet(0, 1)) { F(0, 19, 20, 1, '#8a6f45'); F(0, 18, 20, 1, '#a8905c'); F(0, 17, 20, 1, '#7fb0c8'); F(6 + ((v * 5) | 0), 17, 5, 1, '#dff2fb'); }
  if (!wet(-1, 0)) { F(0, 0, 1, 20, '#8a6f45'); F(1, 0, 1, 20, '#a8905c'); F(2, 0, 1, 20, '#7fb0c8'); }
  if (!wet(1, 0)) { F(19, 0, 1, 20, '#8a6f45'); F(18, 0, 1, 20, '#a8905c'); F(17, 0, 1, 20, '#7fb0c8'); }
  /* 연잎 */
  if (v > 0.78 && inner) { F(7, 10, 4, 3, '#3f7a3c'); F(8, 10, 2, 1, '#4f8f48'); F(9, 11, 1, 1, '#2f5b2c'); }
  /* 반짝임 */
  if (v > 0.55) F(12, 6, 3, 1, '#a8d4e8');
}

/* ---------------- 도로 ---------------- */

function pRoad(F, tx, ty, kind, at, ch) {
  const curve = kind === 'circuit' || kind === 'champion';
  const road = curve ? '#5c6170' : '#6f7482';
  F(0, 0, 20, 20, road);
  /* 아스팔트 알갱이 */
  for (let i = 0; i < 6; i++) {
    const x = (thash(tx, ty, 60 + i) * 19) | 0;
    const y = (thash(tx, ty, 80 + i) * 19) | 0;
    F(x, y, 1, 1, i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.12)');
  }
  const v = thash(tx, ty, 4);
  if (v > 0.55) F(2 + ((v * 6) | 0), 5 + ((v * 9) % 8 | 0), 4, 1, 'rgba(0,0,0,0.07)');

  const isR = c => c === '=' || c === '>';
  const up = isR(at(0, -1)), dn = isR(at(0, 1)), lf = isR(at(-1, 0)), rt = isR(at(1, 0));
  const horiz = lf && rt, vert = up && dn;

  /* 타이어가 지나간 자리 — 진행 방향을 따라 옅은 두 줄 */
  if (horiz) { F(0, 5, 20, 2, 'rgba(0,0,0,0.06)'); F(0, 13, 20, 2, 'rgba(0,0,0,0.06)'); }
  if (vert) { F(5, 0, 2, 20, 'rgba(0,0,0,0.06)'); F(13, 0, 2, 20, 'rgba(0,0,0,0.06)'); }

  /* 가장자리 — 연석(서킷) 또는 흰 선 + 턱 */
  const kerbA = '#e9e3d2', kerbB = '#c0392b';
  const edgeLine = curve ? '#e9e3d2' : '#d9d5c4';
  if (!up) {
    F(0, 0, 20, 1, 'rgba(0,0,0,0.18)');
    F(0, 1, 20, 2, edgeLine);
    if (curve) {
      for (let x = 0; x < 20; x += 8) F(x + ((tx % 2) ? 4 : 0), 3, 4, 2, kerbB);
    }
    F(0, 5, 20, 1, 'rgba(255,255,255,0.05)');
  }
  if (!dn) {
    F(0, 19, 20, 1, 'rgba(0,0,0,0.2)');
    F(0, 17, 20, 2, edgeLine);
    if (curve) for (let x = 0; x < 20; x += 8) F(x + ((tx % 2) ? 0 : 4), 15, 4, 2, kerbB);
    F(0, 14, 20, 1, 'rgba(255,255,255,0.05)');
  }
  if (!lf) {
    F(0, 0, 1, 20, 'rgba(0,0,0,0.18)');
    F(1, 0, 2, 20, edgeLine);
    if (curve) for (let y = 0; y < 20; y += 8) F(3, y + ((ty % 2) ? 4 : 0), 2, 4, kerbB);
  }
  if (!rt) {
    F(19, 0, 1, 20, 'rgba(0,0,0,0.2)');
    F(17, 0, 2, 20, edgeLine);
    if (curve) for (let y = 0; y < 20; y += 8) F(15, y + ((ty % 2) ? 0 : 4), 2, 4, kerbB);
  }

  /* 가운데 차선 — 점선 */
  const dash = curve ? '#f2e6b8' : '#efe7c4';
  if (horiz) {
    if (tx % 2 === 0) {
      F(2, 9, 9, 2, dash);
      F(2, 9, 9, 1, '#fbf5d8');
    }
  } else if (vert) {
    if (ty % 2 === 0) {
      F(9, 2, 2, 9, dash);
      F(9, 2, 1, 9, '#fbf5d8');
    }
  }

  if (ch === '>') {
    F(4, 4, 2, 12, '#f6efd2');
    F(9, 5, 2, 10, '#f6efd2');
    F(14, 4, 2, 12, '#f6efd2');
  }
}

/* ---------------- 건물 ---------------- */

function pBuilding(F, tx, ty, ch, at, shade2) {
  const up = at(0, -1), down = at(0, 1);
  const isRoof = down === 'b' || down === 'd';
  const isTop = up !== 'b' && up !== 'd';

  if (isRoof) {
    F(0, 0, 20, 20, '#b0453a');
    /* 지붕 기와 — 줄마다 살짝 다른 톤, 엇갈린 타일 */
    for (let y = 0, row = 0; y < 20; y += 5, row++) {
      F(0, y, 20, 1, '#8d342a');
      const off = (row % 2) ? 3 : 0;
      for (let x = off - 6; x < 20; x += 8) {
        F(x, y + 1, 6, 4, row % 2 ? '#b64b3d' : '#bb5344');
        F(x, y + 1, 6, 1, '#cd6a58');
      }
      F(0, y + 4, 20, 1, '#9c3a2f');
    }
    if (isTop) {
      F(0, 0, 20, 4, '#7d2c22');
      F(0, 1, 20, 1, '#a5503f');
      F(0, 4, 20, 1, '#e0a08a');
    } else {
      F(0, 0, 20, 1, '#a83f34');
      F(0, 1, 20, 1, 'rgba(0,0,0,0.10)');
    }
    return;
  }

  /* 벽면 */
  F(0, 0, 20, 20, '#efe5cb');
  F(0, 0, 20, 4, '#ddcfb2');
  F(0, 3, 20, 1, 'rgba(150,130,100,0.35)');
  F(0, 16, 20, 4, '#d5c8ac');
  F(0, 16, 20, 1, '#c3b598');
  F(17, 4, 3, 12, 'rgba(160,140,105,0.18)');
  if (ch === 'd') {
    F(4, 3, 12, 17, '#4a2f1a');
    F(5, 4, 10, 16, '#7d5330');
    F(6, 5, 8, 1, '#5e3d22');
    F(6, 8, 8, 1, '#93613a');
    F(6, 12, 8, 1, '#93613a');
    F(6, 15, 8, 1, '#5e3d22');
    F(11, 10, 2, 2, '#e8c060');
    F(11, 10, 1, 1, '#fff2b8');
    F(4, 19, 12, 1, '#b8a98c');
    return;
  }
  /* 창문 2개 — 프레임 + 유리 반사 + 창턱 */
  const win = (x) => {
    F(x - 1, 4, 9, 8, '#5c6f7c');
    F(x, 5, 7, 6, '#6f8c9c');
    F(x, 5, 7, 2, '#a9c6d4');
    F(x, 5, 3, 1, '#e2f2fa');
    F(x, 7, 1, 4, '#8fb0be');
    F(x + 3, 6, 1, 5, '#5f7f90');
    F(x - 1, 10, 9, 1, '#c9bca0');
    F(x + 1, 12, 5, 1, 'rgba(120,100,70,0.15)');
  };
  const h2 = (tx * 5 + ty * 3) % 2;
  if (h2 === 0) { win(2); F(13, 5, 5, 6, '#e2d7bc'); F(13, 5, 5, 1, '#cbbfa2'); }
  else { win(10); F(2, 5, 5, 6, '#e2d7bc'); F(2, 5, 5, 1, '#cbbfa2'); }
  F(0, 4, 1, 12, '#cbbfa2');
  F(19, 4, 1, 12, '#cbbfa2');
}

/* ---------------- 자연물 ---------------- */

function pTreeTrunk(F, tx, ty) {
  const v = thash(tx, ty, 31);
  F(0, 19, 20, 1, 'rgba(30,50,20,0.18)');
  F(7, 12, 6, 8, '#5a4227');
  F(8, 12, 4, 8, '#6f5333');
  F(8, 12, 2, 8, '#84663f');
  F(7, 16, 6, 1, '#4a3520');
  F(11, 13, 1, 3, '#4a3520');
  /* 바닥 그림자 */
  F(4, 17, 12, 3, 'rgba(24,44,20,0.16)');
  F(6, 19, 9, 2, 'rgba(24,44,20,0.12)');
  if (v > 0.5) { F(2, 15, 2, 3, '#4f7d33'); F(16, 14, 2, 3, '#5e8e3d'); }
}

function pTreeCanopy(g, px, py, tx, ty) {
  const v = thash(tx, ty, 32);
  const variant = (thash(tx, ty, 33) * 3) | 0;
  const x = px - 3, y = py - 13;
  const F = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  const dk = '#264b24', base = '#2f5b2c', mid = '#3a6b32', hi = '#4a8442', hi2 = '#5b9a4d';

  if (variant === 0) {
    F(3, 2, 20, 20, dk); F(2, 5, 22, 13, dk); F(5, 0, 17, 22, dk);
    F(3, 3, 19, 18, base); F(2, 6, 21, 12, base); F(6, 1, 15, 20, base);
    F(6, 3, 12, 7, mid); F(10, 9, 10, 7, '#38702f'); F(3, 9, 8, 6, '#336130');
    F(8, 2, 9, 3, hi); F(9, 1, 6, 2, hi2); F(4, 7, 4, 3, '#48803c');
    F(15, 5, 4, 2, '#46803c'); F(6, 12, 5, 2, '#2b5228'); F(12, 14, 6, 2, '#2b5228');
    F(18, 10, 3, 3, base); F(4, 14, 3, 3, '#2b5228');
    if (v > 0.6) F(7, 6, 1, 1, '#6cb85a');
    F(13, 8, 1, 1, hi2);
  } else if (variant === 1) {
    /* 키 큰 나무 — 위로 뾰족한 수관 */
    F(6, 0, 12, 3, dk); F(4, 3, 16, 3, dk); F(3, 6, 19, 6, dk);
    F(2, 10, 21, 10, dk); F(4, 18, 17, 3, dk);
    F(7, 1, 10, 3, base); F(5, 4, 15, 3, base); F(4, 7, 17, 6, base);
    F(3, 11, 19, 8, base); F(5, 17, 14, 3, base);
    F(8, 2, 7, 3, mid); F(6, 6, 9, 5, mid); F(12, 9, 8, 7, '#38702f');
    F(4, 12, 6, 5, '#336130');
    F(9, 1, 5, 2, hi); F(7, 5, 4, 2, hi); F(6, 8, 3, 2, '#48803c');
    F(14, 12, 5, 2, '#2b5228'); F(6, 15, 7, 2, '#2b5228');
    if (v > 0.5) F(13, 6, 1, 1, '#6cb85a');
    F(10, 4, 1, 1, hi2);
  } else {
    /* 넓은 두 덩이 — 좌우로 퍼진 수관 */
    F(0, 6, 24, 12, dk); F(4, 2, 16, 18, dk); F(2, 9, 20, 8, dk);
    F(1, 7, 22, 10, base); F(5, 3, 14, 16, base); F(3, 10, 18, 6, base);
    F(2, 9, 8, 7, '#336130'); F(13, 8, 8, 8, '#38702f'); F(8, 4, 8, 6, mid);
    F(5, 3, 6, 2, hi); F(9, 2, 4, 2, hi2); F(14, 10, 4, 3, '#46803c');
    F(3, 12, 5, 2, '#2b5228'); F(10, 14, 6, 2, '#2b5228');
    if (v > 0.55) F(6, 6, 1, 1, '#6cb85a');
    F(16, 6, 1, 1, hi2);
  }
}

function pBush(F, tx, ty) {
  const v = thash(tx, ty, 41);
  F(1, 18, 18, 2, 'rgba(24,44,20,0.16)');
  F(1, 4, 18, 15, '#264b24');
  F(2, 5, 16, 13, '#356b2e');
  F(2, 3, 16, 4, '#3f7a34');
  F(4, 5, 5, 3, '#4d8f3e');
  F(11, 8, 5, 3, '#4d8f3e');
  F(6, 12, 4, 3, '#2c5a24');
  F(13, 13, 4, 2, '#48823a');
  F(3, 2, 14, 2, '#4a8c3a');
  F(5, 2, 6, 1, '#5fa04a');
  F(1, 16, 18, 3, '#224a1e');
  if (v > 0.55) { F(6, 9, 2, 2, '#c0392b'); F(14, 6, 2, 2, '#c0392b'); }
  else if (v > 0.3) { F(9, 5, 2, 1, '#6cb85a'); }
}

function pRock(F, tx) {
  const v = thash((tx % 9), 5, 51);
  /* 바닥 그림자 */
  F(2, 18, 16, 2, 'rgba(24,44,20,0.18)');
  F(4, 17, 12, 1, 'rgba(24,44,20,0.12)');
  /* 바위 덩어리 — 계단식 윤곽으로 둥글게 */
  F(6, 3, 8, 1, '#7b7a75');
  F(4, 4, 12, 2, '#7b7a75');
  F(3, 6, 14, 9, '#7b7a75');
  F(4, 15, 12, 2, '#6d6c68');
  F(5, 4, 10, 2, '#8f8e89');
  F(4, 6, 12, 8, '#9c9b95');
  F(6, 5, 8, 4, '#b0afa8');
  F(7, 4, 5, 3, '#c6c5bc');
  F(8, 4, 3, 1, '#dedcd2');
  /* 그늘 · 균열 */
  F(14, 7, 2, 8, '#85847f');
  F(3, 12, 12, 3, '#8a8983');
  F(8, 9, 1, 5, '#8f8e88');
  F(11, 11, 3, 1, '#8f8e88');
  F(5, 14, 3, 1, '#6a6964');
  /* 이끼 · 풀 */
  if (v > 0.4) { F(4, 8, 2, 2, '#4f7d33'); F(5, 7, 1, 1, '#5e8e3d'); F(13, 14, 3, 2, '#4f7d33'); }
  else { F(12, 6, 2, 1, '#5e8e3d'); }
}

function pSign(F) {
  F(0, 19, 20, 1, 'rgba(24,44,20,0.18)');
  F(9, 9, 2, 11, '#6b4e2a');
  F(9, 9, 1, 11, '#8a6a3c');
  F(1, 2, 18, 10, '#3f3a30');
  F(2, 3, 16, 8, '#e3d5ae');
  F(2, 3, 16, 1, '#f6ecc8');
  F(3, 3, 1, 8, '#c9b98e');
  F(4, 5, 10, 1, '#6f5836');
  F(4, 7, 7, 1, '#8a7350');
  F(4, 9, 11, 1, '#8a7350');
  F(1, 11, 18, 1, '#2f2a22');
}

function pLamp(F) {
  F(0, 19, 20, 1, 'rgba(24,44,20,0.18)');
  F(8, 3, 4, 17, '#41454d');
  F(8, 3, 1, 17, '#6a6f79');
  F(10, 3, 1, 17, '#2e3238');
  F(7, 18, 6, 2, '#353941');
  F(6, 1, 8, 3, '#2b2f36');
  F(7, 1, 6, 2, '#ffe89a');
  F(8, 2, 4, 1, '#fff8cc');
  /* 바닥 빛 웅덩이 */
  F(3, 15, 14, 5, 'rgba(255,232,154,0.10)');
  F(5, 10, 10, 8, 'rgba(255,232,154,0.07)');
}

function pFence(F, at) {
  const up = at(0, -1), dn = at(0, 1);
  F(0, 19, 20, 1, 'rgba(24,44,20,0.16)');
  F(0, 7, 20, 2, '#8a6a44');
  F(0, 7, 20, 1, '#b08b5c');
  F(0, 12, 20, 2, '#7a5a38');
  F(0, 12, 20, 1, '#a4825a');
  if (up !== 'f' || dn !== 'f') {
    F(2, 3, 3, 16, '#6f5133');
    F(2, 3, 1, 16, '#95744c');
    F(15, 3, 3, 16, '#6f5133');
    F(15, 3, 1, 16, '#95744c');
  } else {
    F(9, 3, 2, 16, '#6f5133');
    F(9, 3, 1, 16, '#8f7048');
  }
  F(3, 18, 2, 1, 'rgba(0,0,0,0.15)');
  F(16, 18, 2, 1, 'rgba(0,0,0,0.15)');
}

function pPlanter(F, tx, ty) {
  const v = thash(tx, ty, 61);
  F(3, 17, 15, 2, 'rgba(24,44,20,0.18)');
  F(3, 9, 14, 9, '#8a8276');
  F(3, 9, 14, 2, '#a8a094');
  F(3, 16, 14, 2, '#6f6a60');
  F(4, 8, 12, 2, '#4a3a26');
  /* 관목과 꽃 */
  F(5, 2, 10, 7, '#2f5b2c');
  F(6, 1, 8, 6, '#3f7a36');
  F(7, 1, 5, 4, '#4d8b42');
  F(8, 0, 3, 2, '#5fa04a');
  F(9, 7, 2, 2, '#5a4227');
  if (v > 0.5) { F(6, 4, 2, 2, '#e05a5a'); F(11, 2, 2, 2, '#e8c04a'); F(9, 5, 2, 2, '#e07ac0'); }
  else { F(7, 3, 2, 2, '#f2e6a0'); F(12, 5, 2, 2, '#e8c04a'); }
}

function pTire(F, tx, ty) {
  const tire = (x, y) => {
    F(x, y, 10, 10, '#17181c');
    F(x + 1, y + 1, 8, 8, '#282a30');
    F(x + 2, y + 2, 6, 6, '#15161a');
    F(x + 3, y + 3, 4, 4, '#3a3d44');
    F(x + 4, y + 4, 2, 2, '#4a4e56');
    F(x + 1, y + 1, 8, 1, '#3f424a');
  };
  tire(1, 8); tire(9, 3); tire(9, 11); tire(0, 0);
  F(0, 19, 20, 1, 'rgba(24,44,20,0.2)');
  F(2, 18, 16, 1, '#2a2a2e');
}

/* ---------------- 타일 디스패처 ---------------- */

function drawTile(g, ch, px, py, kind, tx, ty, grid) {
  const at = (dx, dy) => {
    const yy = ty + dy, xx = tx + dx;
    if (yy < 0 || yy >= grid.length) return '#';
    const row = grid[yy];
    if (xx < 0 || xx >= row.length) return '#';
    return row[xx];
  };
  const F = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(px + x, py + y, w, h); };
  const dirt = kind === 'offroad';
  const isR = c => c === '=' || c === '>';

  if (ch === '=' || ch === '>') { pRoad(F, tx, ty, kind, at, ch); return; }
  if (ch === 'w') { pWater(F, tx, ty, at); return; }

  /* 지면을 깔고, 도로·물에 접한 가장자리를 부드럽게 잇는다 */
  const lip = () => {
    if (dirt) return;
    const nb = { up: at(0, -1), dn: at(0, 1), lf: at(-1, 0), rt: at(1, 0) };
    if (isR(nb.up)) { F(0, 0, 20, 2, '#63913f'); F(0, 2, 20, 1, 'rgba(99,145,63,0.55)'); F(3, 2, 1, 3, '#4f7d33'); F(12, 2, 1, 2, '#8fbe61'); }
    if (isR(nb.dn)) { F(0, 18, 20, 2, '#5b8a39'); F(5, 16, 1, 2, '#4f7d33'); F(14, 17, 1, 2, '#8fbe61'); }
    if (isR(nb.lf)) { F(0, 0, 2, 20, '#63913f'); F(2, 0, 1, 20, 'rgba(99,145,63,0.5)'); F(2, 4, 1, 3, '#4f7d33'); }
    if (isR(nb.rt)) { F(18, 0, 2, 20, '#5b8a39'); F(17, 0, 1, 20, 'rgba(99,145,63,0.45)'); F(17, 12, 1, 3, '#8fbe61'); }
    if (nb.up === 'w') { F(0, 0, 20, 2, '#4d7a35'); F(2, 2, 3, 1, '#8e6f45'); }
    if (nb.dn === 'w') { F(0, 17, 20, 3, '#4d7a35'); }
  };

  if (ch === '.') {
    if (dirt) pDirt(F, tx, ty); else pGrass(F, tx, ty);
    lip();
    return;
  }
  if (ch === ',') {
    pTallGrass(F, tx, ty, dirt);
    lip();
    return;
  }
  if (ch === '~') { pDirt(F, tx, ty); return; }

  /* 지면 위에 얹히는 구조물 · 자연물 */
  if (dirt) pDirt(F, tx, ty); else pGrass(F, tx, ty);
  lip();

  switch (ch) {
    case 'b': case 'd': pBuilding(F, tx, ty, ch, at); return;
    case 'o': pRock(F, tx, ty); return;
    case 'S': pSign(F); return;
    case 'L': pLamp(F); return;
    case 'f': pFence(F, at); return;
    case 'h': pBush(F, tx, ty); return;
    case 'p': pPlanter(F, tx, ty); return;
    case 'T': pTire(F, tx, ty); return;
    case '#': pTreeTrunk(F, tx, ty); return;
    default: break;
  }
}

/* ---------------- 바닥 잔디테일 자동 산포 ----------------
   지도에 손으로 찍지 않아도 들판이 비어 보이지 않게,
   타일 해시로 작은 돌·꽃·마른 풀·균열을 흩뿌린다(맵 캔버스에 한 번만 굽는다).
*/
function scatterGround(g, grid, tx, ty, ch) {
  if (ch !== '.' && ch !== ',' && ch !== '~') return;
  const v = thash(tx, ty, 77);
  const ox = tx * TPX, oy = ty * TPX;
  const F = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(ox + x, oy + y, w, h); };
  const dirt = ch === '~';
  if (dirt) {
    if (v < 0.26) {                       /* 작은 돌무더기 */
      F(4 + ((v * 40) | 0), 6, 3, 2, '#a5947c'); F(4 + ((v * 40) | 0), 6, 2, 1, '#d6cab2');
      F(6 + ((v * 30) | 0), 12, 2, 1, '#8f7d62');
    } else if (v < 0.42) {                /* 마른 관목 — 잔가지 무더기 */
      F(9, 10, 1, 4, '#8a8447'); F(8, 11, 4, 1, '#9c9452');
      F(8, 9, 1, 2, '#7f7a42'); F(11, 12, 1, 2, '#7f7a42');
      F(10, 8, 1, 2, '#a8a05c'); F(7, 13, 2, 1, '#6f6a38');
    } else if (v < 0.52) {                /* 바닥 균열 */
      F(3, 8, 1, 2, 'rgba(96,74,42,0.30)'); F(4, 10, 2, 1, 'rgba(96,74,42,0.26)');
      F(6, 11, 1, 2, 'rgba(96,74,42,0.20)'); F(5, 13, 2, 1, 'rgba(96,74,42,0.16)');
    } else if (v < 0.56) {                /* 옅은 바퀴 자국 조각 */
      F(2, 10, 11, 1, 'rgba(238,220,178,0.16)'); F(4, 12, 9, 1, 'rgba(100,78,44,0.14)');
    }
  } else {
    if (v < 0.14) {                       /* 꽃 무리 */
      const cx = 4 + ((v * 60) | 0), cy = 5 + ((v * 40) | 0);
      F(cx, cy, 1, 1, '#f6eec4'); F(cx + 2, cy + 1, 1, 1, '#f6eec4'); F(cx + 1, cy + 2, 1, 1, '#e6cf7a');
      F(cx + 1, cy - 1, 1, 1, '#f6eec4');
    } else if (v < 0.24) {                /* 조약돌 */
      F(12, 7, 2, 1, '#a9b78f'); F(12, 7, 1, 1, '#cad6b4');
    } else if (v < 0.33) {                /* 풀 포기 */
      F(6, 11, 1, 3, '#4f7d33'); F(7, 10, 1, 4, '#8fbe61'); F(8, 12, 1, 2, '#5e8e3d');
      F(7, 9, 1, 1, '#a8d070');
    }
  }
}

/* ---------------- 전체 노이즈 텍스처 ----------------
   타일 단위 반복으로 생기는 '플라스틱' 느낌을 없애는 미세 결.
*/
const NOISE_PAT = (() => {
  const c = document.createElement('canvas');
  c.width = 40; c.height = 40;
  const g = c.getContext('2d');
  let seed = 1337;
  const rr = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < 150; i++) {
    const x = (rr() * 40) | 0, y = (rr() * 40) | 0;
    g.fillStyle = rr() > 0.5 ? 'rgba(255,255,240,0.10)' : 'rgba(20,30,10,0.10)';
    g.fillRect(x, y, 1, 1);
  }
  return c;
})();

function overlayNoise(g, w, h) {
  const pat = g.createPattern(NOISE_PAT, 'repeat');
  g.fillStyle = pat;
  g.fillRect(0, 0, w, h);
}

/* 나무 수관은 지면 타일을 모두 깐 뒤 한 번 더 그려 겹치게 한다 */
function drawTreeCanopies(g, grid, tx0, ty0) {
  for (let ty = 0; ty < grid.length; ty++) {
    for (let tx = 0; tx < grid[ty].length; tx++) {
      if (grid[ty][tx] === '#') pTreeCanopy(g, tx * TPX, ty * TPX, tx, ty);
    }
  }
}
