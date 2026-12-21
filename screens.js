/* =========================================================
   POCKET CAR — screens.js
   타이틀 · 스타팅 · 메뉴 · 목표 · 도감 · 가방 · 상점 · 엔딩 · 입력 · 루프
   ========================================================= */

const KEYSTATE = { a: false, b: false };

const UI = {
  title: { cursor: 0 },
  starter: { cursor: 1, confirm: false },
  menu: { cursor: 0 },
  party: { cursor: 0, mode: 'list', sub: 0 },
  dex: { cursor: 0, scroll: 0, mode: 'list' },
  bag: { cursor: 0 },
  shop: { cursor: 0 },
  quest: { cursor: 0 },
  end: null,
  toast: null,
};

const MENU_ITEMS = ['파티', '도감', '가방', '목표', '난이도', '대사 속도', '저장', '닫기'];
const SHOP_ITEMS = [
  { id: 'basic', name: '일반 차키', price: 200, desc: '포획률 ×1.0' },
  { id: 'turbo', name: '터보 키', price: 800, desc: '포획률 ×1.75' },
  { id: 'master', name: '마스터 키', price: 2500, desc: '포획률 ×14' },
  { id: 'booster', name: '부스터', price: 300, desc: 'HP 30 회복' },
  { id: 'tune', name: '풀튠 키트', price: 900, desc: 'HP 전체 회복' },
];

function toast(text, dur) { UI.toast = { text, t: dur || 1.8 }; }

function updateHUD() {
  const loc = document.getElementById('sbLoc');
  const keys = document.getElementById('sbKeys');
  const dex = document.getElementById('sbDex');
  const chapter = document.getElementById('sbCh');
  const fieldMode = ['FIELD', 'MENU', 'SHOP', 'DEX', 'PARTY', 'BAG', 'BATTLE', 'QUEST', 'ENDING'].includes(G.mode);
  if (loc) loc.textContent = fieldMode && MAPS[G.mapId] ? MAPS[G.mapId].name : 'POCKET CAR';
  if (keys) keys.textContent = '🔑 ' + (G.bag.keys.basic + G.bag.keys.turbo + G.bag.keys.master);
  if (dex) dex.textContent = `도감 ${dexCount()}/${DEX_TOTAL}`;
  if (chapter) {
    const o = objective();
    chapter.textContent = o ? `CH.${o.chapter}` : 'CLEAR';
    chapter.style.display = fieldMode ? '' : 'none';
  }
  const snd = document.getElementById('sbSnd');
  if (snd) {
    snd.textContent = G.meta.sound ? '♪' : '✕';
    snd.classList.toggle('off', !G.meta.sound);
  }
}

/* =========================================================
   타이틀
   ========================================================= */
function drawTitle() {
  const t = G.t;

  /* 하늘 — 해질녘 그라데이션 */
  const sky = ctx.createLinearGradient(0, 0, 0, 116);
  sky.addColorStop(0, '#141d2c');
  sky.addColorStop(0.38, '#2a3a4e');
  sky.addColorStop(0.66, '#5b5a66');
  sky.addColorStop(0.86, '#a5734e');
  sky.addColorStop(1, '#cf9458');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCREEN_W, 118);

  /* 별 · 햇빛 */
  for (let i = 0; i < 18; i++) {
    const x = (i * 61 + 9) % SCREEN_W, y = (i * 23 + 5) % 52;
    const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 1.6 + i));
    ctx.fillStyle = 'rgba(255,246,210,' + a.toFixed(2) + ')';
    ctx.fillRect(x, y, 1, 1);
  }
  const sunX = 188, sunY = 92;
  const glow = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, 62);
  glow.addColorStop(0, 'rgba(255,226,150,0.42)');
  glow.addColorStop(0.45, 'rgba(255,196,120,0.16)');
  glow.addColorStop(1, 'rgba(255,196,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 64, sunY - 64, 128, 128);
  ctx.fillStyle = '#f7d98a';
  ctx.beginPath(); ctx.arc(sunX, sunY, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fdf0c0';
  ctx.beginPath(); ctx.arc(sunX - 2, sunY - 2, 9, 0, Math.PI * 2); ctx.fill();

  /* 구름 띠 */
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 84 + t * (5 + i * 2)) % 320) - 60;
    const cy = 26 + i * 13;
    ctx.fillStyle = 'rgba(240,230,220,' + (0.10 + i * 0.04).toFixed(2) + ')';
    ctx.fillRect(cx, cy + 3, 46 - i * 4, 3);
    ctx.fillRect(cx + 8, cy, 26 - i * 3, 3);
    ctx.fillRect(cx + 20, cy + 6, 18, 2);
  }

  /* 먼 능선 · 앞 능선 */
  ctx.fillStyle = '#2b4152';
  ctx.beginPath();
  ctx.moveTo(0, 112); ctx.lineTo(28, 92); ctx.lineTo(58, 104); ctx.lineTo(96, 86);
  ctx.lineTo(132, 103); ctx.lineTo(170, 88); ctx.lineTo(206, 102); ctx.lineTo(240, 94);
  ctx.lineTo(240, 118); ctx.lineTo(0, 118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1b2d3a';
  ctx.beginPath();
  ctx.moveTo(0, 118); ctx.lineTo(34, 100); ctx.lineTo(72, 112); ctx.lineTo(112, 98);
  ctx.lineTo(156, 112); ctx.lineTo(200, 102); ctx.lineTo(240, 112);
  ctx.lineTo(240, 122); ctx.lineTo(0, 122); ctx.closePath(); ctx.fill();

  /* 도로 — 원근 */
  const road = (y0, y1, x0a, x0b, x1a, x1b, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x0a, y0); ctx.lineTo(x1a, y1); ctx.lineTo(x1b, y1); ctx.lineTo(x0b, y0);
    ctx.closePath(); ctx.fill();
  };
  ctx.fillStyle = '#20262e';
  ctx.fillRect(0, 118, SCREEN_W, SCREEN_H - 118);
  road(118, 160, 74, 166, -40, 280, '#2f3a46');
  /* 중앙 점선 */
  for (let i = 0; i < 7; i++) {
    const k = (i + ((t * 0.35) % 1)) / 7;
    const y = 120 + k * k * 40;
    const w = 2 + k * 9;
    ctx.fillStyle = 'rgba(232,223,192,0.9)';
    ctx.fillRect(120 - w / 2, y, w, 2 + k * 2);
  }
  /* 가장자리 선 */
  ctx.strokeStyle = 'rgba(210,206,190,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(74, 118); ctx.lineTo(-40, 160); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(166, 118); ctx.lineTo(280, 160); ctx.stroke();
  /* 가드레일 */
  ctx.fillStyle = '#8f99a4';
  ctx.fillRect(0, 116, SCREEN_W, 2);
  ctx.fillStyle = '#5d6770';
  for (let x = 4; x < SCREEN_W; x += 24) ctx.fillRect(x, 116, 2, 5);

  /* 달리는 차 — 헤드라이트 빛무리 */
  const fleet = ['pony', 'pride', 'mustang', 'ae86', 'gt40', 'countach', 'gt3rs'];
  const idx = Math.floor(t / 4.5) % fleet.length;
  const cx = ((t * 52) % 360) - 110;
  const beam = ctx.createLinearGradient(cx + 56, 0, cx + 150, 0);
  beam.addColorStop(0, 'rgba(255,244,190,0.30)');
  beam.addColorStop(1, 'rgba(255,244,190,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx + 56, 132); ctx.lineTo(cx + 160, 120); ctx.lineTo(cx + 160, 150); ctx.lineTo(cx + 56, 144);
  ctx.closePath(); ctx.fill();
  drawCar(ctx, CARS_BY_ID[fleet[idx]], cx, 122, 2, false);

  /* 타이틀 판 */
  panel(18, 8, 204, 54, { fill: '#121821', line: '#e3b34a' });
  txt('POCKET CAR', SCREEN_W / 2 + 1, 15, '#0a0e14', 'center', 21);
  txt('POCKET CAR', SCREEN_W / 2, 14, '#f5d76e', 'center', 21);
  ctx.fillStyle = 'rgba(245,215,110,0.35)';
  ctx.fillRect(34, 38, 172, 1);
  txt('역대 자동차 도감 RPG', SCREEN_W / 2, 41, '#d8dcc8', 'center', 10);

  if (G.loaded) {
    const b = G.meta.badges || 0;
    panel(62, 116, 116, 34, { fill: '#121821', line: '#8a8f7a' });
    const opts = ['이어하기', '새로 시작'];
    for (let i = 0; i < 2; i++) {
      const y = 120 + i * 13;
      const sel = UI.title.cursor === i;
      if (sel) { ctx.fillStyle = 'rgba(245,215,110,0.20)'; ctx.fillRect(66, y - 1, 108, 12); }
      txt(opts[i], 120, y, sel ? '#f5d76e' : '#c8c4b4', 'center', 10);
    }
    txt(`트로피 ${trophiesCount()}/8 · 도감 ${dexCount()}/${DEX_TOTAL}`, 120, 142, '#8f9a7a', 'center', 8);
  } else {
    if (Math.sin(t * 3) > -0.3) {
      panel(84, 122, 72, 18, { fill: '#121821', line: '#e3b34a' });
      txt('PRESS  A', SCREEN_W / 2, 126, '#f5d76e', 'center', 11);
    }
  }

  /* 화면 테두리 · 비네트 */
  ctx.strokeStyle = '#0c1218';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, SCREEN_W - 2, SCREEN_H - 2);
  const vig = ctx.createRadialGradient(120, 80, 60, 120, 80, 180);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
}

function titleInput(act) {
  if (act === 'up' || act === 'down') {
    if (G.loaded) { UI.title.cursor = (UI.title.cursor + 1) % 2; Snd.play('cursor'); }
  } else if (act === 'a' || act === 'start') {
    Snd.play('select');
    Snd.resume();
    if (G.loaded && UI.title.cursor === 0) {
      BGM.start('field');
      G.mode = 'FIELD';
      snapCamera();
      updateHUD();
      if (!G.party.length) newGame();
    } else {
      newGame();
    }
  }
}

function newGame() {
  G.party = [];
  G.storage = [];
  G.dex = { seen: {}, caught: {} };
  G.bag = { credits: 500, keys: { basic: 8, turbo: 0, master: 0 }, items: { booster: 4, tune: 0, fuel: 0 } };
  G.meta = { sound: G.meta.sound, started: false, badges: 0, champion: false, starter: null, steps: 0, story: {}, title: '', difficulty: G.meta.difficulty || 'normal', textSpeed: textSpeed() };
  G.story = {};
  G.flags = {};
  G.mapId = 'town';
  G.player = { x: 6, y: 6, dir: 'down', moving: null, step: 0 };
  G.mode = 'STARTER';
  UI.starter = { cursor: 1, confirm: false };
  snapCamera();
  Snd.play('select');
  runScene('intro');
}

/* =========================================================
   스타팅 선택
   ========================================================= */
const STARTERS = ['pony', 'mustang', 'ae86'];

function drawStarter() {
  ctx.fillStyle = '#33424a';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.fillStyle = '#3e4f58';
  ctx.fillRect(0, 0, SCREEN_W, 16);
  ctx.fillStyle = '#4d616a';
  ctx.fillRect(0, 15, SCREEN_W, 1);
  txt('차박사의 연구소', 8, 3, '#dfe6d8', 'left', 9);
  /* 바닥 타일 */
  for (let y = 94; y < SCREEN_H; y += 20) {
    for (let x = 0; x < SCREEN_W; x += 20) {
      ctx.fillStyle = ((x / 20 + y / 20) % 2 === 0) ? '#54686f' : '#4b5f66';
      ctx.fillRect(x, y, 20, 20);
    }
  }
  /* 벽면 차트 · 선반 */
  ctx.fillStyle = '#e6dfc8';
  ctx.fillRect(150, 17, 84, 18);
  ctx.fillStyle = '#b8453a'; ctx.fillRect(150, 17, 84, 2);
  ctx.fillStyle = '#9a9a86';
  for (let i = 0; i < 3; i++) ctx.fillRect(155, 21 + i * 4, 64, 1);
  ctx.fillStyle = '#6a8a5a'; ctx.fillRect(155, 21, 28, 1);
  ctx.fillStyle = '#8a7a5a';
  ctx.fillRect(150, 38, 84, 2);

  drawBigPerson(2, 19, 'doc', 1);

  for (let i = 0; i < 3; i++) {
    const m = CARS_BY_ID[STARTERS[i]];
    const cx = 30 + i * 70;
    const sel = UI.starter.cursor === i;
    if (sel) {
      ctx.fillStyle = 'rgba(245,215,110,0.14)';
      ctx.fillRect(cx, 38, 68, 56);
      ctx.strokeStyle = '#f5d76e';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx + 0.5, 38.5, 67, 55);
    }
    fitTxt(m.name, cx + 34, 41, 66, sel ? '#ffe9a8' : '#dbe2dc', 9);
    ctx.fillStyle = TYPES[m.type].color;
    ctx.fillRect(cx + 20, 52, 28, 2);
    drawCar(ctx, m, cx + 2, 55, 2, false);
  }

  panel(4, 96, 232, 60);
  const m = CARS_BY_ID[STARTERS[UI.starter.cursor]];
  if (UI.starter.confirm) {
    txt(`차박사: ${m.name}, 이 녀석이겠나?`, 12, 101, C.ink, 'left', 10);
    txt('A 시작  ·  B 취소', 12, 116, '#6a6270', 'left', 9);
    txt(`${m.maker} ${m.year} · ${TYPES[m.type].name}`, 12, 132, '#6d3a8a', 'left', 8);
    const g = m.grade;
    gradeBadge(g, 196, 130, 8);
  } else {
    txt('차박사: 좋은 차는 좋은 주인을 만나야 하지.', 12, 101, C.ink, 'left', 10);
    txt('세 대 중 한 대를 골라 평생의 파트너로 삼게.', 12, 114, C.ink, 'left', 10);
    txt(`${m.name} · ${TYPES[m.type].name} · ${m.grade}급 · Lv.6`, 12, 132, '#6d3a8a', 'left', 8);
    if (Math.sin(G.t * 4) > 0) txt('◀ ▶', 228, 132, '#c8433a', 'right', 8);
  }
}

function starterInput(act) {
  if (act === 'left') { UI.starter.cursor = (UI.starter.cursor + 2) % 3; UI.starter.confirm = false; Snd.play('cursor'); }
  else if (act === 'right') { UI.starter.cursor = (UI.starter.cursor + 1) % 3; UI.starter.confirm = false; Snd.play('cursor'); }
  else if (act === 'a') {
    if (!UI.starter.confirm) { UI.starter.confirm = true; Snd.play('select'); return; }
    pickStarter(STARTERS[UI.starter.cursor]);
  } else if (act === 'b') {
    if (UI.starter.confirm) { UI.starter.confirm = false; Snd.play('cancel'); }
  }
}

function pickStarter(id) {
  const car = newCar(id, 6);
  G.party = [car];
  G.meta.starter = id;
  G.meta.started = true;
  dexCatch(id);
  saveAll();
  updateHUD();
  G.mode = 'FIELD';
  G.mapId = 'town';
  const sp = MAPS.town.spawn;
  G.player = { x: sp.x, y: sp.y, dir: 'down', moving: null, step: 0 };
  snapCamera();
  BGM.start('field');
  Snd.play('catch');
  G.scene = { id: 'starter' };
  say([
    `${eul(mOf(car).name)} 받게!`,
    '야생 자동차는 차키로 잡을 수 있다네. HP를 깎을수록 잘 잡히지.',
    '방향키로 걷고, A로 말을 걸고, B로 메뉴를 열 수 있다네.',
    '동쪽 국도로 나가 보게. 정비소와 상점은 마을 안에 있네.',
  ], {
    name: '차박사',
    onDone: () => { G.scene = null; runScene('rival1'); },
  });
}

/* =========================================================
   메뉴
   ========================================================= */
function openMenu() {
  if (G.dialog || G.scene || G.mode !== 'FIELD' || G.player.moving) return;
  Snd.play('select');
  G.mode = 'MENU';
  UI.menu.cursor = 0;
}

function drawMenu() {
  drawField();
  ctx.fillStyle = 'rgba(10,12,10,0.60)';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  panel(50, 6, 140, 148);
  txt('메뉴', 68, 10, '#6d3a8a', 'left', 11);
  ctx.fillStyle = '#c9c2ae';
  ctx.fillRect(58, 24, 124, 1);
  MENU_ITEMS.forEach((it, i) => {
    const y = 27 + i * 12;
    const sel = UI.menu.cursor === i;
    if (sel) {
      ctx.fillStyle = '#e8e0c8';
      ctx.fillRect(58, y - 1, 124, 12);
      ctx.fillStyle = '#c8433a';
      ctx.fillRect(58, y - 1, 2, 12);
    }
    txt(it, 68, y, sel ? '#20202a' : '#575062', 'left', 9);
    if (it === '난이도') {
      txt('◀ ' + diffCfg().name + ' ▶', 178, y, sel ? '#6d3a8a' : '#8d86a0', 'right', 9);
    } else if (it === '대사 속도') {
      txt('◀ ' + TEXT_SPEEDS[textSpeed()].name + ' ▶', 178, y, sel ? '#6d3a8a' : '#8d86a0', 'right', 9);
    }
  });
  const o = objective();
  ctx.fillStyle = '#c9c2ae';
  ctx.fillRect(58, 121, 124, 1);
  txt(chapterTitle(), 58, 125, '#6d3a8a', 'left', 8);
  wrapLines(o ? o.text : '', 118, 8).slice(0, 2).forEach((ln, i) => {
    txt(ln, 58, 135 + i * 9, '#6a6270', 'left', 8);
  });
}

function menuInput(act) {
  const cur = MENU_ITEMS[UI.menu.cursor];
  if (act === 'up') { UI.menu.cursor = (UI.menu.cursor + MENU_ITEMS.length - 1) % MENU_ITEMS.length; Snd.play('cursor'); }
  else if (act === 'down') { UI.menu.cursor = (UI.menu.cursor + 1) % MENU_ITEMS.length; Snd.play('cursor'); }
  else if ((act === 'left' || act === 'right') && cur === '난이도') {
    const d = cycleDifficulty(act === 'right' ? 1 : -1);
    Snd.play('select');
    toast(`난이도 · ${DIFFS[d].name}`);
  }
  else if ((act === 'left' || act === 'right') && cur === '대사 속도') {
    const n = clamp(textSpeed() + (act === 'right' ? 1 : -1), 1, 3);
    G.meta.textSpeed = n;
    savePart('meta');
    Snd.play('select');
    toast(`대사 속도 · ${TEXT_SPEEDS[n].name}`);
  }
  else if (act === 'b') { Snd.play('cancel'); G.mode = 'FIELD'; }
  else if (act === 'a') {
    Snd.play('select');
    const it = MENU_ITEMS[UI.menu.cursor];
    if (it === '파티') openParty();
    else if (it === '도감') openDex();
    else if (it === '가방') openBag();
    else if (it === '목표') openQuest();
    else if (it === '난이도') {
      const d = cycleDifficulty(1);
      toast(`난이도 · ${DIFFS[d].name}`);
    }
    else if (it === '대사 속도') {
      G.meta.textSpeed = textSpeed() >= 3 ? 1 : textSpeed() + 1;
      savePart('meta');
      toast(`대사 속도 · ${TEXT_SPEEDS[textSpeed()].name}`);
    }
    else if (it === '저장') doSave();
    else G.mode = 'FIELD';
  }
}

function doSave() {
  saveAll();
  Snd.play('save');
  toast('저장했다!');
  if (G.mode === 'MENU') G.mode = 'FIELD';
}

/* =========================================================
   목표 (스토리 가이드)
   ========================================================= */
function openQuest() {
  G.mode = 'QUEST';
  UI.quest.cursor = 0;
  Snd.play('select');
}

function drawTrophyIcon(x, y, on) {
  const c1 = on ? '#e9c45c' : '#333c48';
  const c2 = on ? '#fff2b8' : '#4f5a66';
  ctx.fillStyle = c1;
  ctx.fillRect(x, y + 1, 9, 5);
  ctx.fillRect(x + 1, y + 6, 7, 2);
  ctx.fillRect(x + 4, y + 8, 1, 3);
  ctx.fillRect(x + 2, y + 11, 5, 1);
  ctx.fillRect(x - 2, y + 2, 2, 3);
  ctx.fillRect(x + 9, y + 2, 2, 3);
  ctx.fillStyle = c2;
  ctx.fillRect(x + 1, y + 2, 3, 2);
}

function drawQuest() {
  ctx.fillStyle = '#141a22';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.fillStyle = '#26303c';
  ctx.fillRect(0, 0, SCREEN_W, 18);
  ctx.fillStyle = '#37455a';
  ctx.fillRect(0, 17, SCREEN_W, 1);
  txt('모험 목표', 8, 3, '#f0e8d0', 'left', 10);
  if (G.meta.title) txt(`「${G.meta.title}」`, 116, 4, '#f5d76e', 'center', 8);
  txt(`트로피 ${trophiesCount()}/8`, 232, 4, '#e0c67a', 'right', 8);

  const o = objective();
  panel(6, 21, 228, 54, { fill: '#f8f4e6' });
  txt(chapterTitle(), 14, 26, '#6d3a8a', 'left', 10);
  ctx.fillStyle = '#c9c2ae';
  ctx.fillRect(14, 38, 212, 1);
  const emptyMsg = G.meta.title ? `모든 목표를 달성했다. ${G.meta.title}!` : '모든 목표를 달성했다. 자유 주행을 즐겨 보자.';
  wrapLines(o ? o.text : emptyMsg, 208, 9).slice(0, 2).forEach((ln, i) => {
    txt(ln, 14, 42 + i * 11, C.ink, 'left', 9);
  });
  if (o && o.where) txt(`▸ ${o.where}`, 14, 64, '#3f7a3a', 'left', 8);

  /* 진행도 보드 */
  ctx.fillStyle = '#1b232d';
  ctx.fillRect(6, 79, 228, 49);
  ctx.fillStyle = '#2c3846';
  ctx.fillRect(6, 79, 228, 1);
  ctx.fillRect(6, 127, 228, 1);
  txt(`국내 트로피 ${domesticTrophies()}/4`, 12, 82, '#7f8f9e', 'left', 7);
  const badges = [['Route', '국도'], ['Circuit', '서킷'], ['Offroad', '험로'], ['Coast', '해안']];
  badges.forEach(([k, n], i) => {
    const on = !!G.story['badge' + k];
    const cx = 20 + i * 29;
    drawTrophyIcon(cx - 6, 88, on);
    txt(n, cx, 104, on ? '#ffe9a8' : '#5a6470', 'center', 7);
  });

  txt('ECU 단서', 128, 82, '#7f8f9e', 'left', 7);
  const clue = [['clueF40', 'F40'], ['clueMcl', 'MCL'], ['clueChi', 'CHI']];
  clue.forEach(([k, n], i) => {
    const on = !!G.story[k];
    const x = 128 + i * 22;
    ctx.fillStyle = on ? '#c99a2e' : '#232c36';
    ctx.fillRect(x, 92, 19, 10);
    if (on) {
      ctx.fillStyle = '#8a6a10';
      ctx.fillRect(x + 1, 93, 17, 8);
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(x + 2, 94, 2, 2);
    }
    txt(n, x + 9, 93, on ? '#fff3b0' : '#4f5a66', 'center', 6);
  });

  LEGEND_ORDER.forEach((id, i) => {
    const on = !!G.story['legend_' + id];
    const x = 128 + i * 36;
    txt(on ? '●' : '○', x, 105, on ? '#5fc85f' : '#3a444e', 'left', 7);
    const label = { f40: 'F40', mclarenf1: 'MCL', chiron: 'CHI' }[id];
    txt(label, x + 8, 105, on ? '#c8d4c8' : '#5a6470', 'left', 7);
  });

  /* 트로피: 국내 4 + 세계 4 */
  ctx.fillStyle = '#2c3846';
  ctx.fillRect(12, 113, 216, 1);
  txt(`세계 ${gpTrophies()}/4`, 12, 118, '#7f8f9e', 'left', 7);
  const trophyLabels = ['모나코', '뉘르부르크', '도쿄', '라스베이거스'];
  const trophyX = [46, 88, 140, 172];
  GP_KEYS.forEach((k, i) => {
    const on = !!G.story[k];
    const tx = trophyX[i];
    drawTrophyIcon(tx, 115, on);
    txt(trophyLabels[i], tx + 12, 118, on ? '#ffe9a8' : '#5a6470', 'left', 7);
  });

  /* 다음 목표 2개 */
  const allSt = STAGES.concat(GP_STAGES);
  let idx;
  if (G.story.ending) {
    idx = allSt.findIndex(s => o && s.id === o.id);
    if (idx < 0) idx = allSt.length;
  } else {
    idx = STAGES.findIndex(s => !G.story[s.id]);
    if (idx < 0) idx = STAGES.length;
  }
  const list = (G.story.ending ? allSt : STAGES);
  list.slice(Math.max(0, idx), Math.max(0, idx) + 2).forEach((st, i) => {
    const y = 131 + i * 10;
    const done = !!G.story[st.id];
    const cur = i === 0;
    txt(`${done ? '✓' : (cur ? '▶' : '·')} ${st.chapter}장 ${st.text}`, 10, y, cur ? '#ffe9a8' : '#7a8490', 'left', 7);
  });
  if (!o) {
    txt(`도감 ${dexCount()}/${DEX_TOTAL} · 전설 ${legendsCaught()}/3`, 10, 132, '#c8d0c8', 'left', 8);
    txt('자유 주행 — 도감을 완성해 보자.', 10, 142, '#7a8490', 'left', 8);
  }
  txt('B 닫기', 232, 150, '#6a7480', 'right', 8);
}

function questInput(act) {
  if (act === 'b' || act === 'a') { Snd.play('cancel'); G.mode = 'MENU'; }
}

/* =========================================================
   파티
   ========================================================= */
function openParty() {
  G.mode = 'PARTY';
  UI.party = { cursor: Math.min(UI.party.cursor || 0, 5), mode: 'list', tab: 'party', swap: null, scroll: 0 };
}

function drawParty() {
  ctx.fillStyle = '#1b2426';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  if (UI.party.mode === 'detail') return drawPartyDetail();

  const onStorage = UI.party.tab === 'storage';
  ctx.fillStyle = '#232f31';
  ctx.fillRect(0, 0, SCREEN_W, 21);
  ctx.fillStyle = '#33474a';
  ctx.fillRect(0, 20, SCREEN_W, 1);
  const tabs = [['파티', 'party', `${G.party.length}/6`], ['차고', 'storage', String(G.storage.length)]];
  let tx = 6;
  tabs.forEach(([label, id, count]) => {
    const active = UI.party.tab === id;
    const w = measure(label, 9) + measure(count, 8) + 26;
    if (active) {
      ctx.fillStyle = '#e8e2cc';
      ctx.fillRect(tx, 3, w, 16);
      ctx.fillStyle = '#c8433a';
      ctx.fillRect(tx, 3, w, 2);
      txt(label, tx + 6, 7, '#1b2426', 'left', 9);
      txt(count, tx + w - 6, 7, '#6a6050', 'right', 8);
    } else {
      txt(label, tx + 6, 7, '#8f9c98', 'left', 9);
      txt(count, tx + w - 6, 7, '#5f6c68', 'right', 8);
    }
    tx += w + 6;
  });
  txt('◀▶', 232, 7, '#5f6c68', 'right', 8);

  const list = onStorage ? G.storage : G.party;
  const vis = 6;
  let scroll = UI.party.scroll || 0;
  const cur = UI.party.cursor;
  if (cur < scroll) scroll = cur;
  if (cur >= scroll + vis) scroll = cur - vis + 1;
  UI.party.scroll = scroll;

  for (let i = 0; i < vis; i++) {
    const idx = scroll + i;
    const y = 24 + i * 19;
    const c = list[idx];
    const sel = UI.party.cursor === idx && !!c;
    if (!c) {
      if (!onStorage) {
        txt('—', 14, y + 6, '#3f4c4c', 'left', 10);
        txt('비어 있음', 50, y + 5, '#3f4c4c', 'left', 9);
      }
      continue;
    }
    const m = mOf(c);
    if (sel) {
      ctx.fillStyle = UI.party.swap != null && !onStorage ? 'rgba(200,67,58,0.22)' : 'rgba(245,215,110,0.16)';
      ctx.fillRect(4, y - 1, 232, 19);
    }
    ctx.fillStyle = TYPES[m.type].color;
    ctx.fillRect(6, y + 1, 2, 16);
    drawCar(ctx, m, 10, y + 1, 1, false);
    const gw = gradeBadge(gradeOf(m), 44, y + 2, 7);
    fitTxt(m.name, 44 + gw + 2, y + 1, 86, sel ? '#ffe9a8' : '#e0dccc', 10, 'left');
    txt('Lv.' + c.lv, 44 + gw + 2, y + 11, '#9fb0a8', 'left', 8);
    const r = c.hp / Math.max(1, c.hpMax);
    ctx.fillStyle = '#0f1a18';
    ctx.fillRect(150, y + 11, 54, 4);
    ctx.fillStyle = c.hp <= 0 ? '#6a5a5a' : (r > 0.5 ? '#4fa84a' : r > 0.22 ? '#d8a63a' : '#c8433a');
    ctx.fillRect(150, y + 11, Math.round(54 * clamp(r, 0, 1)), 4);
    txt(`${Math.max(0, c.hp)}/${c.hpMax}`, 232, y + 1, '#c8d0c8', 'right', 9);
  }

  if (onStorage && !G.storage.length) {
    txt('차고가 비어 있다.', 120, 76, '#4f5c58', 'center', 9);
  }

  let hint;
  if (onStorage) hint = 'A 파티로 · ◀ 파티 탭';
  else if (UI.party.swap != null) hint = '교체할 자리를 A로 선택 (B 취소)';
  else hint = 'A 상세 · ▶ 차고';
  if (onStorage && G.party.length >= 6) hint = 'A 교체 · ◀ 파티 탭';
  txt(hint, 120, 149, '#7f8a86', 'center', 8);
}

function drawPartyDetail() {
  const c = G.party[UI.party.cursor];
  if (!c) { UI.party.mode = 'list'; return; }
  const m = mOf(c);
  ctx.fillStyle = '#16201f';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.fillStyle = '#2c3a3c';
  ctx.fillRect(0, 0, SCREEN_W, 18);
  const nameW = Math.min(120, measure(m.name, 10));
  const gw = gradeBadge(gradeOf(m), 8, 4, 7);
  txt(m.name, 8 + gw + 2, 4, '#f0e8d0', 'left', 10);
  txt(`No.${String(m.no).padStart(2, '0')}`, 8 + gw + 2 + nameW + 6, 5, '#7f8a80', 'left', 8);
  txt('B 닫기', 232, 5, '#8d86a0', 'right', 8);

  drawCar(ctx, m, 8, 18, CAR_PX, true);
  txt(`${m.maker} · ${m.year}`, 8, 82, '#a8b8b0', 'left', 8);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(7, 93, 37, 13);
  ctx.fillStyle = TYPES[m.type].color;
  ctx.fillRect(8, 94, 34, 11);
  txt(TYPES[m.type].name, 25, 95, TYPES[m.type].ink || '#101418', 'center', 8);

  const x = 128;
  txt(`Lv.${c.lv}`, x, 20, '#ffe9a8', 'left', 11);
  txt(`HP  ${Math.max(0, c.hp)}/${c.hpMax}`, x, 35, '#d8e0d8', 'left', 9);
  ctx.fillStyle = '#0f1a18';
  ctx.fillRect(x, 46, 74, 4);
  const r = c.hp / Math.max(1, c.hpMax);
  ctx.fillStyle = r > 0.5 ? '#4fa84a' : r > 0.22 ? '#d8a63a' : '#c8433a';
  ctx.fillRect(x, 46, Math.round(74 * clamp(r, 0, 1)), 4);
  txt(`공격 ${statsOf(c).atk}`, x, 54, '#c8d4c8', 'left', 9);
  txt(`방어 ${statsOf(c).def}`, x, 65, '#c8d4c8', 'left', 9);
  txt(`속도 ${statsOf(c).spd}`, x, 76, '#c8d4c8', 'left', 9);
  const need = expNeed(c.lv, gradeOf(m));
  txt(`다음 Lv까지 ${Math.max(0, need - (c.exp || 0))}`, x, 88, '#8fb08f', 'left', 8);

  panel(4, 104, 232, 44);
  m.moves.forEach((id, i) => {
    const mv = MOVES[id];
    const y = 109 + i * 9;
    ctx.fillStyle = TYPES[mv.t].color;
    ctx.fillRect(12, y + 1, 6, 6);
    txt(mv.n, 24, y - 1, C.ink, 'left', 9);
    txt(mv.p ? '위력 ' + mv.p : '보조', 224, y - 1, '#7a7086', 'right', 8);
  });
  if (G.party.length > 1) txt('▲▼ 파티 순서 변경 · B 닫기', 120, 150, '#7f8a86', 'center', 8);
}

function partyInput(act) {
  if (UI.party.mode === 'detail') {
    if (act === 'b' || act === 'a') { UI.party.mode = 'list'; Snd.play('cancel'); return; }
    /* ▲▼ 로 파티 순서 바꾸기 */
    if ((act === 'up' || act === 'down') && G.party.length > 1) {
      const i = UI.party.cursor;
      const j = act === 'up' ? i - 1 : i + 1;
      if (j >= 0 && j < G.party.length) {
        const t = G.party[i]; G.party[i] = G.party[j]; G.party[j] = t;
        UI.party.cursor = j;
        savePart('party');
        Snd.play('cursor');
        toast('파티 순서를 바꿨다');
      } else Snd.play('bump');
    }
    return;
  }
  const onStorage = UI.party.tab === 'storage';
  const list = onStorage ? G.storage : G.party;
  const n = Math.max(1, list.length);

  if (act === 'left' && onStorage) { UI.party.tab = 'party'; UI.party.cursor = 0; UI.party.swap = null; Snd.play('cursor'); return; }
  if (act === 'right' && !onStorage) { UI.party.tab = 'storage'; UI.party.cursor = 0; UI.party.swap = null; Snd.play('cursor'); return; }

  if (act === 'up') { UI.party.cursor = (UI.party.cursor + n - 1) % n; Snd.play('cursor'); }
  else if (act === 'down') { UI.party.cursor = (UI.party.cursor + 1) % n; Snd.play('cursor'); }
  else if (act === 'a') {
    if (!onStorage && UI.party.swap != null) {
      if (!G.party.length) { Snd.play('bump'); return; }
      const pIdx = UI.party.cursor;
      const sIdx = UI.party.swap;
      const tmp = G.party[pIdx];
      G.party[pIdx] = G.storage[sIdx];
      G.storage[sIdx] = tmp;
      UI.party.swap = null;
      UI.party.cursor = pIdx;
      savePart('party'); savePart('storage');
      Snd.play('select');
      toast('자동차를 교체했다');
      return;
    }
    if (!onStorage) {
      if (G.party.length) { UI.party.mode = 'detail'; Snd.play('select'); }
      return;
    }
    if (!G.storage.length) { Snd.play('bump'); return; }
    const sIdx = UI.party.cursor;
    if (G.party.length < 6) {
      G.party.push(G.storage.splice(sIdx, 1)[0]);
      savePart('party'); savePart('storage');
      Snd.play('select');
      toast('파티에 추가했다');
      UI.party.cursor = Math.min(sIdx, Math.max(0, G.storage.length - 1));
      return;
    }
    UI.party.swap = sIdx;
    UI.party.tab = 'party';
    UI.party.cursor = 0;
    Snd.play('select');
    return;
  } else if (act === 'b') {
    Snd.play('cancel');
    if (UI.party.swap != null) {
      UI.party.swap = null;
      UI.party.tab = 'storage';
      UI.party.cursor = 0;
      return;
    }
    if (onStorage) { UI.party.tab = 'party'; UI.party.cursor = 0; }
    else G.mode = 'MENU';
  }
}

/* =========================================================
   도감
   ========================================================= */
function openDex() {
  G.mode = 'DEX';
  UI.dex.mode = 'list';
  UI.dex.cursor = clamp(UI.dex.cursor, 0, CARS.length - 1);
}

function dexState(id) {
  if (G.dex.caught[id]) return 2;
  if (G.dex.seen[id]) return 1;
  return 0;
}

function drawDex() {
  if (UI.dex.mode === 'detail') return drawDexDetail();
  if (UI.dex.mode === 'chart') return drawTypeChart();
  ctx.fillStyle = '#12181c';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.fillStyle = '#243036';
  ctx.fillRect(0, 0, SCREEN_W, 18);
  txt('차 도감', 8, 4, '#f0e8d0', 'left', 10);
  txt(`${dexCount()}/${DEX_TOTAL}`, 232, 4, '#e0c67a', 'right', 10);

  const ROWS = 6;
  const cur = UI.dex.cursor;
  let scroll = UI.dex.scroll;
  if (cur < scroll) scroll = cur;
  if (cur >= scroll + ROWS) scroll = cur - ROWS + 1;
  UI.dex.scroll = scroll;

  for (let r = 0; r < ROWS; r++) {
    const i = scroll + r;
    if (i >= CARS.length) break;
    const m = CARS[i];
    const st = dexState(m.id);
    const y = 21 + r * 19;
    const sel = cur === i;
    if (sel) {
      ctx.fillStyle = 'rgba(245,215,110,0.16)';
      ctx.fillRect(2, y - 1, 236, 18);
      ctx.fillStyle = '#c99a2e';
      ctx.fillRect(2, y - 1, 2, 18);
    }
    txt(String(m.no).padStart(3, '0'), 6, y + 4, st ? '#c8c0a0' : '#59626a', 'left', 8);
    if (st === 2) {
      carIcon(m, 30, y + 2);
      const nameW = Math.min(96, measure(m.name, 10));
      fitTxt(m.name, 66, y + 4, 92, sel ? '#ffe9a8' : '#e8e4d4', 10, 'left');
      gradeBadge(gradeOf(m), 158, y + 4, 7);
      ctx.fillStyle = TYPES[m.type].color;
      ctx.fillRect(181, y + 4, 3, 11);
      if (m.legend) {
        ctx.fillStyle = '#c99a2e';
        ctx.fillRect(66 + Math.min(96, Math.round(nameW)) + 3, y + 4, 19, 9);
        txt('전설', 66 + Math.min(96, Math.round(nameW)) + 12.5, y + 4, '#fff6d0', 'center', 7);
      }
      txt('●', 228, y + 5, '#5fc85f', 'right', 8);
    } else if (st === 1) {
      ctx.fillStyle = '#1e282c';
      ctx.fillRect(30, y + 1, 32, 15);
      txt('?', 46, y + 3, '#3d4a52', 'center', 11);
      txt('???', 66, y + 4, sel ? '#d8cf9a' : '#727c80', 'left', 10);
      txt('목격', 228, y + 5, '#8a8a72', 'right', 8);
    } else {
      txt('???', 66, y + 4, sel ? '#a89f7a' : '#4a5258', 'left', 10);
    }
  }
  txt('A 상세 · ▶ 상성표 · B 닫기', 120, 150, '#7f8a86', 'center', 8);
}

/* 타입 상성표: 다섯 타입이 시계 방향으로 서로를 이긴다 */
function drawTypeChart() {
  ctx.fillStyle = '#12181c';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.fillStyle = '#243036';
  ctx.fillRect(0, 0, SCREEN_W, 18);
  txt('타입 상성표', 8, 4, '#f0e8d0', 'left', 10);
  txt('◀ 돌아가기', 232, 4, '#8fa0a4', 'right', 8);

  const cyc = ['sport', 'muscle', 'offroad', 'classic', 'ev'];
  const pos = [[120, 40], [176, 68], [154, 111], [86, 111], [64, 68]];
  for (let i = 0; i < 5; i++) {
    const a = pos[i], b = pos[(i + 1) % 5];
    const x1 = a[0] + (b[0] - a[0]) * 0.36, y1 = a[1] + (b[1] - a[1]) * 0.36;
    const x2 = a[0] + (b[0] - a[0]) * 0.67, y2 = a[1] + (b[1] - a[1]) * 0.67;
    ctx.strokeStyle = '#c9b06a';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.fillStyle = '#c9b06a';
    ctx.beginPath();
    ctx.moveTo(x2 + Math.cos(ang) * 4.5, y2 + Math.sin(ang) * 4.5);
    ctx.lineTo(x2 + Math.cos(ang + 2.5) * 4.5, y2 + Math.sin(ang + 2.5) * 4.5);
    ctx.lineTo(x2 + Math.cos(ang - 2.5) * 4.5, y2 + Math.sin(ang - 2.5) * 4.5);
    ctx.closePath(); ctx.fill();
  }
  cyc.forEach((t, i) => {
    const info = TYPES[t];
    const x = pos[i][0], y = pos[i][1], w = 46, h = 15;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.roundRect(x - w / 2 + 1, y - h / 2 + 2, w, h, 7); ctx.fill();
    ctx.fillStyle = info.color;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x - w / 2 + 6, y - h / 2 + 1, w - 12, 1);
    txt(info.name, x, y - 5, info.ink || '#ffffff', 'center', 8);
  });

  ctx.fillStyle = '#2a3840';
  ctx.fillRect(8, 128, 224, 1);
  txt('화살표 방향은 이기는 쪽(1.5배), 반대는 불리(0.75배)', 120, 132, '#c8d0c4', 'center', 7);
  txt('예: 스포츠→머슬→오프로드→클래식→전동→스포츠', 120, 144, '#8fa0a4', 'center', 7);
}

function carIcon(m, x, y) {
  const c = mkSprite(m, 1, false);
  ctx.drawImage(c, 0, 4, 32, 15, x, y, 32, 15);
}

function habitatOf(id) {
  const car = CARS_BY_ID[id];
  if (car && car.legend) return '숨은 장소 (전설)';
  for (const mid of Object.keys(MAPS)) {
    const m = MAPS[mid];
    if (m.enc && m.enc.some(e => e.id === id)) return m.name;
  }
  return '어딘가';
}

function drawDexDetail() {
  const m = CARS[UI.dex.cursor];
  const st = dexState(m.id);
  ctx.fillStyle = '#12181c';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.fillStyle = '#243036';
  ctx.fillRect(0, 0, SCREEN_W, 18);
  txt(`No.${String(m.no).padStart(3, '0')}`, 8, 4, '#e0c67a', 'left', 10);
  const dgw = st ? gradeBadge(gradeOf(m), 58, 4, 7) : 0;
  txt(st ? m.name : '???', 58 + dgw + (st ? 2 : 0), 4, '#f0e8d0', 'left', 10);
  if (st && m.legend) {
    const w = Math.min(96, measure(m.name, 10));
    ctx.fillStyle = '#c99a2e';
    ctx.fillRect(58 + dgw + 6 + Math.round(w), 4, 20, 9);
    txt('전설', 58 + dgw + 16 + Math.round(w), 4, '#fff6d0', 'center', 7);
  }
  txt('B 닫기', 232, 4, '#8d86a0', 'right', 8);

  if (st === 0) {
    ctx.fillStyle = '#1b2429';
    ctx.fillRect(6, 22, 100, 64);
    ctx.fillStyle = '#243036';
    for (let i = 0; i < 8; i++) ctx.fillRect(6 + i * 13, 22, 6, 64);
    txt('?', 56, 42, '#3d4a52', 'center', 30);
    txt('아직 만나지 못한 자동차다.', 112, 26, '#8a9298', 'left', 9);
    txt(`소문: ${habitatOf(m.id)}`, 112, 42, '#5f6a70', 'left', 8);
    txt('차키로 잡으면 기록된다.', 112, 54, '#5f6a70', 'left', 8);
    return;
  }

  drawCar(ctx, m, 4, 22, CAR_PX, true);
  if (st === 1) {
    ctx.fillStyle = 'rgba(12,16,18,0.80)';
    ctx.fillRect(4, 22, 104, 64);
    txt('실루엣', 56, 50, '#41505a', 'center', 9);
  }

  const x = 116;
  txt(`${m.maker} · ${m.year}`, x, 22, '#a8b8b0', 'left', 9);
  ctx.fillStyle = TYPES[m.type].color;
  ctx.fillRect(x, 34, 34, 12);
  txt(TYPES[m.type].name, x + 17, 36, TYPES[m.type].ink || '#101418', 'center', 8);
  txt(`${gradeOf(m)} ${gradeInfo(gradeOf(m)).name}`, x + 40, 36, gradeInfo(gradeOf(m)).color, 'left', 8);
  txt(`출력 ${m.spec.power}`, x, 52, '#c8d0c8', 'left', 8);
  txt(`가속 ${m.spec.accel}`, x, 63, '#c8d0c8', 'left', 8);
  txt(`중량 ${m.spec.weight}`, x, 74, '#c8d0c8', 'left', 8);

  panel(4, 90, 232, 44);
  const desc = st === 2 ? m.desc : '목격한 자동차다. 포획하면 상세 정보가 열린다.';
  wrapLines(desc, 208, 9).slice(0, 3).forEach((ln, i) => txt(ln, 12, 94 + i * 12, C.ink, 'left', 9));

  const order = [['HP', m.stats.hp], ['공격', m.stats.atk], ['방어', m.stats.def], ['속도', m.stats.spd]];
  order.forEach(([n, v], i) => {
    const bx = 8 + i * 58;
    txt(n, bx, 137, '#8d9a96', 'left', 7);
    txt(String(v), bx + 44, 137, '#c8d0c8', 'right', 7);
    ctx.fillStyle = '#25302f';
    ctx.fillRect(bx, 147, 46, 3);
    ctx.fillStyle = '#c99a2e';
    ctx.fillRect(bx, 147, Math.round(46 * clamp(v / 110, 0, 1)), 3);
  });
}

function dexInput(act) {
  if (UI.dex.mode === 'chart') {
    if (act === 'b' || act === 'a' || act === 'left' || act === 'right') { UI.dex.mode = 'list'; Snd.play('cancel'); }
    return;
  }
  if (UI.dex.mode === 'detail') {
    if (act === 'b' || act === 'a') { UI.dex.mode = 'list'; Snd.play('cancel'); }
    return;
  }
  if (act === 'up') { UI.dex.cursor = (UI.dex.cursor + CARS.length - 1) % CARS.length; Snd.play('cursor'); }
  else if (act === 'down') { UI.dex.cursor = (UI.dex.cursor + 1) % CARS.length; Snd.play('cursor'); }
  else if (act === 'a') { UI.dex.mode = 'detail'; Snd.play('select'); }
  else if (act === 'right' || act === 'left') { UI.dex.mode = 'chart'; Snd.play('select'); }
  else if (act === 'b') { Snd.play('cancel'); G.mode = 'MENU'; }
}

/* =========================================================
   가방
   ========================================================= */
function openBag() {
  G.mode = 'BAG';
  UI.bag.cursor = 0;
  UI.bag.pick = null;
}

function bagList() {
  const out = [];
  out.push({ k: 'basic', n: '일반 차키', c: G.bag.keys.basic, d: '포획 ×1.0' });
  out.push({ k: 'turbo', n: '터보 키', c: G.bag.keys.turbo, d: '포획 ×1.75' });
  out.push({ k: 'master', n: '마스터 키', c: G.bag.keys.master, d: '포획 ×14' });
  out.push({ k: 'booster', n: '부스터', c: G.bag.items.booster, d: 'HP 30 회복' });
  out.push({ k: 'tune', n: '풀튠 키트', c: G.bag.items.tune, d: 'HP 전체 회복' });
  out.push({ k: 'fuel', n: '고급 연료', c: G.bag.items.fuel, d: 'HP 전체 회복 · 숨은 아이템' });
  return out;
}

function drawBag() {
  ctx.fillStyle = '#191f22';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.fillStyle = '#29343a';
  ctx.fillRect(0, 0, SCREEN_W, 18);
  txt('가방', 8, 4, '#f0e8d0', 'left', 10);
  txt(`${G.bag.credits} C`, 232, 4, '#e0c67a', 'right', 10);
  if (UI.bag.pick) return drawBagPicker();

  const list = bagList();
  list.forEach((it, i) => {
    const y = 21 + i * 17;
    const sel = UI.bag.cursor === i;
    if (sel) {
      ctx.fillStyle = 'rgba(245,215,110,0.16)';
      ctx.fillRect(2, y - 1, 236, 16);
      ctx.fillStyle = '#c99a2e';
      ctx.fillRect(2, y - 1, 2, 16);
    }
    txt(it.n, 12, y, sel ? '#ffe9a8' : '#dcd8c8', 'left', 9);
    txt(it.d, 92, y + 1, '#8f9a96', 'left', 7);
    txt('×' + it.c, 232, y, it.c > 0 ? '#e8f0e8' : '#5a6266', 'right', 9);
  });

  panel(4, 124, 232, 32);
  const it = list[UI.bag.cursor];
  const usable = it && (it.k === 'booster' || it.k === 'tune' || it.k === 'fuel');
  txt(usable ? 'A 사용 — HP가 줄어든 차에게' : '차키는 배틀에서 던져 쓴다', 12, 129, C.ink, 'left', 9);
  txt('B 닫기', 12, 142, '#6a6270', 'left', 8);
  txt(`보유 ${it ? it.c : 0}개`, 228, 129, '#7a7086', 'right', 8);
}

/* 아이템을 쓸 자동차 고르기 */
function drawBagPicker() {
  const pk = UI.bag.pick;
  ctx.fillStyle = 'rgba(8,10,12,0.55)';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  panel(16, 26, 208, 112);
  const itemName = (ITEM_INFO[pk.k] || {}).n || '아이템';
  txt(itemName + ' — 어느 차에 쓸까?', 26, 32, '#6d3a8a', 'left', 10);
  G.party.forEach((c, i) => {
    const m = mOf(c);
    const y = 48 + i * 14;
    const sel = pk.cursor === i;
    if (sel) {
      ctx.fillStyle = '#e8e0c8';
      ctx.fillRect(24, y - 2, 192, 13);
      ctx.fillStyle = '#c8433a';
      ctx.fillRect(24, y - 2, 2, 13);
    }
    fitTxt(m.name, 34, y, 96, sel ? '#20202a' : '#575062', 9, 'left');
    const r = c.hp / Math.max(1, c.hpMax);
    ctx.fillStyle = '#b9b2a0';
    ctx.fillRect(136, y + 2, 38, 3);
    ctx.fillStyle = r > 0.5 ? '#4fa84a' : r > 0.22 ? '#d8a63a' : '#c8433a';
    ctx.fillRect(136, y + 2, Math.round(38 * clamp(r, 0, 1)), 3);
    txt(`${Math.max(0, c.hp)}/${c.hpMax}`, 218, y - 1, sel ? '#20202a' : '#7a7086', 'right', 8);
  });
  txt('A 사용 · B 취소', 120, 130, '#6a6270', 'center', 8);
}

function bagInput(act) {
  const list = bagList();
  if (UI.bag.pick) {
    const pk = UI.bag.pick;
    const n = G.party.length;
    if (act === 'up') { pk.cursor = (pk.cursor + n - 1) % n; Snd.play('cursor'); }
    else if (act === 'down') { pk.cursor = (pk.cursor + 1) % n; Snd.play('cursor'); }
    else if (act === 'b') { UI.bag.pick = null; Snd.play('cancel'); }
    else if (act === 'a') {
      const target = G.party[pk.cursor];
      if (!target) { UI.bag.pick = null; return; }
      if (target.hp >= target.hpMax) { Snd.play('bump'); toast('HP가 이미 가득하다'); return; }
      G.bag.items[pk.k]--;
      target.hp = Math.min(target.hpMax, target.hp + (pk.k === 'booster' ? 30 : 999));
      savePart('bag'); savePart('party');
      Snd.play('heal');
      toast(`${mOf(target).name} HP 회복!`);
      UI.bag.pick = null;
    }
    return;
  }
  if (act === 'up') { UI.bag.cursor = (UI.bag.cursor + list.length - 1) % list.length; Snd.play('cursor'); }
  else if (act === 'down') { UI.bag.cursor = (UI.bag.cursor + 1) % list.length; Snd.play('cursor'); }
  else if (act === 'b') { Snd.play('cancel'); G.mode = 'MENU'; }
  else if (act === 'a') {
    const it = list[UI.bag.cursor];
    if (it.k === 'booster' || it.k === 'tune' || it.k === 'fuel') {
      if (it.c <= 0) { Snd.play('bump'); toast('없는 아이템이다'); return; }
      const hurt = G.party.filter(c => c.hp < c.hpMax);
      if (!hurt.length) { Snd.play('bump'); toast('HP가 가득 찬 자동차뿐이다'); return; }
      if (hurt.length === 1) {
        const target = hurt[0];
        G.bag.items[it.k]--;
        target.hp = Math.min(target.hpMax, target.hp + (it.k === 'booster' ? 30 : 999));
        savePart('bag'); savePart('party');
        Snd.play('heal');
        toast(`${mOf(target).name} HP 회복!`);
      } else {
        UI.bag.pick = { k: it.k, cursor: Math.max(0, G.party.indexOf(hurt[0])) };
        Snd.play('select');
      }
    } else {
      Snd.play('bump');
      toast('차키는 배틀에서 사용');
    }
  }
}

/* =========================================================
   상점
   ========================================================= */
function openShop() {
  G.mode = 'SHOP';
  UI.shop.cursor = 0;
  Snd.play('select');
}

function drawShop() {
  ctx.fillStyle = '#20262a';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.fillStyle = '#2f3a40';
  ctx.fillRect(0, 0, SCREEN_W, 18);
  ctx.fillStyle = '#3f4c52';
  ctx.fillRect(0, 17, SCREEN_W, 1);
  txt('차키 상점', 8, 3, '#f0e8d0', 'left', 10);
  txt(`${G.bag.credits} C`, 232, 3, '#e0c67a', 'right', 10);

  SHOP_ITEMS.forEach((it, i) => {
    const y = 23 + i * 20;
    const sel = UI.shop.cursor === i;
    if (sel) {
      ctx.fillStyle = 'rgba(245,215,110,0.16)';
      ctx.fillRect(2, y - 4, 236, 19);
      ctx.fillStyle = '#c8433a';
      ctx.fillRect(2, y - 4, 2, 19);
    }
    txt(it.name, 12, y - 2, sel ? '#ffe9a8' : '#dcd8c8', 'left', 10);
    txt(it.desc, 96, y, '#8f9a96', 'left', 7);
    const own = it.id in G.bag.keys ? G.bag.keys[it.id] : (G.bag.items[it.id] || 0);
    txt(`${it.price}C`, 232, y - 2, G.bag.credits >= it.price ? '#e8efd8' : '#8a6a6a', 'right', 10);
    txt(`보유 ${own}`, 182, y, '#6f7a76', 'right', 7);
  });

  panel(4, 128, 232, 28);
  const it = SHOP_ITEMS[UI.shop.cursor] || SHOP_ITEMS[0];
  const own = it.id in G.bag.keys ? G.bag.keys[it.id] : (G.bag.items[it.id] || 0);
  txt(it.name + ' · 보유 ' + own + '개', 12, 132, C.ink, 'left', 9);
  txt('A 구매 · B 나가기', 12, 143, '#6a6270', 'left', 8);
  txt(G.bag.credits >= it.price ? '구매 가능' : '크레딧 부족', 232, 132, G.bag.credits >= it.price ? '#3f7a3a' : '#c8433a', 'right', 8);
}

function shopInput(act) {
  if (act === 'up') { UI.shop.cursor = (UI.shop.cursor + SHOP_ITEMS.length - 1) % SHOP_ITEMS.length; Snd.play('cursor'); }
  else if (act === 'down') { UI.shop.cursor = (UI.shop.cursor + 1) % SHOP_ITEMS.length; Snd.play('cursor'); }
  else if (act === 'b') { Snd.play('cancel'); G.mode = 'FIELD'; }
  else if (act === 'a') {
    const it = SHOP_ITEMS[UI.shop.cursor];
    if (G.bag.credits < it.price) { Snd.play('bump'); toast('크레딧이 부족하다'); return; }
    G.bag.credits -= it.price;
    if (it.id === 'basic' || it.id === 'turbo' || it.id === 'master') G.bag.keys[it.id]++;
    else G.bag.items[it.id]++;
    savePart('bag');
    updateHUD();
    Snd.play('money');
    toast(`${it.name} 구매!`);
  }
}

/* =========================================================
   엔딩 · 크레딧 · 전당등록
   ========================================================= */
const CREDITS = [
  'POCKET CAR',
  '',
  '역대 자동차 도감 RPG',
  '',
  '',
  '기획 · 제작',
  '차박사 연구소',
  '',
  '',
  '차량 도감',
  '26개 제조사 · 61종',
  '전설의 카 3종',
  '',
  '',
  '무대',
  '모터 타운 → 국도 풀숲',
  '→ 서킷 · 고속도로',
  '→ 험로 · 오프로드',
  '→ 챔피언 서킷',
  '→ 해안 국도 · 선셋 하버',
  '→ 몬테카를로 · 뉘르부르크링',
  '→ 도쿄 시부야 · 라스베이거스',
  '',
  '',
  '등장 인물',
  '차박사 · 라이벌 준',
  '관장 광수 · 태훈 · 민수 · 해랑',
  '그랑프리 챔피언 샤를 · 한스 · 렌 · 잭',
  '세계 챔피언 슈마허',
  '블랙피스톤 피스톤',
  '챔피언 차신',
  '',
  '',
  '그리고 길 위의 모든 자동차에게',
  '',
  '',
  'THANK YOU FOR DRIVING',
];

function updateEnding(dt) {
  const e = UI.end;
  if (!e) return;
  e.t += dt;
  if (e.phase === 'flash' && e.t > 0.9) { e.phase = 'title'; e.t = 0; Snd.play('badge'); }
  else if (e.phase === 'title' && e.t > 2.8) { e.phase = 'credits'; e.t = 0; }
  else if (e.phase === 'credits') {
    e.scroll += dt * 30;
    if (e.scroll > CREDITS.length * 11 + 40) { e.phase = 'hall'; e.t = 0; }
  }
}

function drawEnding() {
  const t = G.t;
  const e = UI.end || { phase: 'title', t: 0, scroll: 0 };
  const world = e.kind === 'world';

  if (e.phase === 'flash') {
    const a = clamp(1 - e.t / 0.9, 0, 1);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    ctx.fillStyle = `rgba(255,240,190,${a})`;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    return;
  }

  if (e.phase === 'title') {
    const g = ctx.createLinearGradient(0, 0, 0, SCREEN_H);
    g.addColorStop(0, '#141821');
    g.addColorStop(0.6, '#241f2c');
    g.addColorStop(1, '#3a2a2a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    for (let i = 0; i < 34; i++) {
      const x = (i * 53 + 11) % SCREEN_W;
      const y = (i * 29 + 7) % 100;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
      ctx.globalAlpha = tw;
      ctx.fillStyle = i % 3 ? '#f0e6c0' : '#e0c060';
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
    const pop = Math.min(1, e.t / 0.5);
    const head = world ? 'WORLD CHAMPION' : 'CHAMPION';
    const sz = (world ? 15 : 20) + (1 - pop) * (world ? 5 : 8);
    txt(head, SCREEN_W / 2 + 1, 30, '#0a0a10', 'center', sz);
    txt(head, SCREEN_W / 2, 29, '#f5d76e', 'center', sz);
    txt(world ? '세계 챔피언 등극' : '포켓카 마스터 등극', SCREEN_W / 2, 56, '#e8dcc0', 'center', 11);

    if (world) {
      // 4개국 그랑프리 트로피
      ['모나코', '뉘르부르크', '도쿄', '라스베이거스'].forEach((n, i) => {
        const cx = 60 + i * 40;
        ctx.fillStyle = '#c99a2e';
        ctx.fillRect(cx - 8, 74, 16, 8);
        ctx.fillRect(cx - 5, 82, 10, 5);
        ctx.fillRect(cx - 1, 87, 2, 5);
        ctx.fillRect(cx - 6, 92, 12, 3);
        ctx.fillRect(cx - 11, 76, 3, 5);
        ctx.fillRect(cx + 8, 76, 3, 5);
        ctx.fillStyle = '#f5d76e';
        ctx.fillRect(cx - 6, 75, 5, 5);
        txt(n, cx, 97, '#e8dcc0', 'center', 6);
      });
    } else {
      // 트로피
      ctx.fillStyle = '#c99a2e';
      ctx.fillRect(110, 76, 20, 5);
      ctx.fillRect(113, 81, 14, 10);
      ctx.fillRect(117, 91, 6, 7);
      ctx.fillRect(110, 98, 20, 5);
      ctx.fillStyle = '#f5d76e';
      ctx.fillRect(115, 77, 5, 8);
    }

    panel(24, 110, 192, 42, { fill: '#1a1a24', line: '#c9a04a' });
    txt(`도감 ${dexCount()}/${DEX_TOTAL}`, 36, 116, '#e8dcc0', 'left', 9);
    txt(`트로피 ${trophiesCount()}/8`, 132, 116, '#e8dcc0', 'left', 9);
    const avg = G.party.length ? Math.round(G.party.reduce((a, c) => a + c.lv, 0) / G.party.length) : 0;
    txt(`평균 Lv.${avg}`, 36, 128, '#c8b890', 'left', 9);
    txt(`크레딧 ${G.bag.credits}`, 132, 128, '#c8b890', 'left', 9);
    txt(`전설 ${legendsCaught()}/3`, 36, 140, '#c8b890', 'left', 9);
    txt(dexCount() >= DEX_TOTAL ? '도감 완성!' : '도감 빈칸 있음', 132, 140, '#9a9a88', 'left', 8);
    return;
  }

  if (e.phase === 'credits') {
    ctx.fillStyle = '#0d1016';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    CREDITS.forEach((line, i) => {
      const y = SCREEN_H - e.scroll + i * 11;
      if (y < -12 || y > SCREEN_H + 4) return;
      const big = i === 0;
      txt(line, SCREEN_W / 2, y, big ? '#f5d76e' : (line === '' ? '#000' : '#c8ccd4'), 'center', big ? 14 : 9);
    });
    if (Math.sin(t * 4) > 0) txt('A 건너뛰기', SCREEN_W - 6, SCREEN_H - 10, '#5a6470', 'right', 7);
    return;
  }

  // 전당등록
  ctx.fillStyle = '#121a16';
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  ctx.fillStyle = '#1d2a22';
  ctx.fillRect(0, 0, SCREEN_W, 20);
  txt('명예의 전당', 8, 4, '#e8dcc0', 'left', 10);
  txt('HALL OF FAME', 232, 5, '#8a9a86', 'right', 8);

  const n = Math.min(3, G.party.length);
  for (let i = 0; i < n; i++) {
    const c = G.party[i];
    const m = mOf(c);
    const y = 26 + i * 34;
    ctx.fillStyle = 'rgba(245,215,110,0.06)';
    ctx.fillRect(6, y, 228, 32);
    ctx.fillStyle = TYPES[m.type].color;
    ctx.fillRect(6, y, 2, 32);
    drawCarFit(ctx, m, 12, y + 1, 58, 30, false);
    txt(m.name, 78, y + 5, '#f0e8d0', 'left', 10);
    txt(`Lv.${c.lv} · ${m.maker} ${m.year}`, 78, y + 17, '#8a9a86', 'left', 8);
    txt(`${c.hpMax} HP`, 228, y + 6, '#c8d0c0', 'right', 9);
  }
  panel(6, 132, 228, 24, { fill: '#1b2a20', line: '#5a7a4a' });
  txt(`도감 ${dexCount()}/${DEX_TOTAL} · 트로피 ${trophiesCount()}/8 · 크레딧 ${G.bag.credits}`, 12, 135, '#d8e4d0', 'left', 7);
  if (Math.sin(t * 3) > -0.2) txt('A  모험 계속하기', 120, 147, '#f5d76e', 'center', 8);
}

function endingInput(act) {
  const e = UI.end;
  if (!e) return;
  if (e.phase === 'flash') { e.phase = 'title'; e.t = 0; return; }
  if (e.phase === 'title') {
    if (act === 'a' || act === 'b') { e.phase = 'credits'; e.t = 0; }
    return;
  }
  if (e.phase === 'credits') {
    if (act === 'a' || act === 'b') { e.phase = 'hall'; e.t = 0; }
    return;
  }
  if (act === 'a' || act === 'b') {
    Snd.play('select');
    G.mode = 'FIELD';
    G.story.ending = true;
    saveStory();
    saveAll();
    BGM.start('field');
    toast(e.kind === 'world' ? '세계 챔피언 등극! 자유 주행을 즐겨 보자' : '전당등록 완료! 도감 완성에 도전해 보자', 2.6);
  }
}

/* =========================================================
   입력 라우팅
   ========================================================= */
function input(act) {
  Snd.resume();
  if (act === 'sound') { toggleSound(); return; }

  if (G.dialog && G.mode !== 'BATTLE') { dialogInput(act); return; }

  switch (G.mode) {
    case 'TITLE': titleInput(act); break;
    case 'STARTER': starterInput(act); break;
    case 'FIELD':
      if (act === 'a') interact();
      else if (act === 'b') openMenu();
      else if (DIRS[act]) Input.set(act, true);
      break;
    case 'BATTLE': battleInput(act); break;
    case 'MENU': menuInput(act); break;
    case 'PARTY': partyInput(act); break;
    case 'DEX': dexInput(act); break;
    case 'BAG': bagInput(act); break;
    case 'SHOP': shopInput(act); break;
    case 'QUEST': questInput(act); break;
    case 'ENDING': endingInput(act); break;
  }
}

/* ---------------- 방향 입력 도우미 ---------------- */
function pressDir(dir) {
  Input.set(dir, true);
  G.player.blockedDir = null;
  const b = document.querySelector('.dp[data-act="' + dir + '"]');
  if (b) b.classList.add('on');
  if (G.mode === 'FIELD') {
    if (G.dialog || G.scene) input(dir);
    else if (!G.player.moving) beginStep(dir, 0);
  } else {
    input(dir);
  }
}
function releaseDir(dir) {
  Input.set(dir, false);
  const b = document.querySelector('.dp[data-act="' + dir + '"]');
  if (b) b.classList.remove('on');
}
function releaseAllDirs() { ['up', 'down', 'left', 'right'].forEach(releaseDir); }

function toggleSound() {
  G.meta.sound = !G.meta.sound;
  savePart('meta');
  updateHUD();
  if (G.meta.sound) { Snd.resume(); Snd.play('select'); BGM.start(G.mode === 'BATTLE' ? 'battle' : 'field'); }
  else BGM.stop();
}

/* =========================================================
   메인 루프
   ========================================================= */
function update(dt) {
  /* B를 누르고 있으면 대사를 잇달아 넘긴다 (선택지에서는 멈춤) */
  const d = G.dialog;
  if (d && !d.choice && KEYSTATE.b) {
    G.ff = (G.ff || 0) + dt;
    if (G.ff > 0.26) {
      G.ffStep = (G.ffStep || 0) + dt;
      if (G.ffStep > 0.085) { G.ffStep = 0; dialogInput('a'); }
    }
  } else { G.ff = 0; G.ffStep = 0; }
  if (G.dialog) updateDialog(dt);
  if (UI.toast) { UI.toast.t -= dt; if (UI.toast.t <= 0) UI.toast = null; }
  if (G.flash) { G.flash.t += dt; if (G.flash.t >= G.flash.dur) G.flash = null; }
  if (G.shake) { G.shake.t += dt; if (G.shake.t >= G.shake.dur) G.shake = null; }

  switch (G.mode) {
    case 'FIELD': updateField(dt); break;
    case 'MENU': case 'PARTY': case 'DEX': case 'BAG': case 'SHOP': case 'QUEST': break;
    case 'BATTLE': battleTick(dt); break;
    case 'ENDING': updateEnding(dt); break;
  }
}

function render() {
  ctx.clearRect(0, 0, SCREEN_W, SCREEN_H);
  switch (G.mode) {
    case 'TITLE': drawTitle(); break;
    case 'STARTER': drawStarter(); if (G.dialog) drawDialog(); break;
    case 'FIELD': drawField(); break;
    case 'MENU': drawMenu(); break;
    case 'PARTY': drawParty(); break;
    case 'DEX': drawDex(); break;
    case 'BAG': drawBag(); break;
    case 'SHOP': drawShop(); break;
    case 'QUEST': drawQuest(); break;
    case 'BATTLE': drawBattle(); break;
    case 'ENDING': drawEnding(); break;
  }
  if (UI.toast) {
    const a = Math.min(1, UI.toast.t * 3);
    ctx.globalAlpha = a;
    const lines = wrapLines(UI.toast.text, 150, 9).slice(0, 2);
    let w = 0;
    lines.forEach(l => { w = Math.max(w, measure(l, 9)); });
    w = Math.min(160, w + 18);
    const h = lines.length * 11 + 7;
    panel(4, 3, w, h, { fill: '#fdfaf0' });
    lines.forEach((l, i) => txt(l, 12, 7 + i * 11, '#20202a', 'left', 9));
    ctx.globalAlpha = 1;
  }
  if (G.flash) {
    ctx.globalAlpha = Math.max(0, 1 - G.flash.t / G.flash.dur);
    ctx.fillStyle = G.flash.color;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    ctx.globalAlpha = 1;
  }
  // 필드 전체 흔들림 (지진 연출)
  if (G.shake && G.mode === 'FIELD') {
    // drawField가 이미 그려졌으므로 살짝 덧그리기 대신 플래시로 대체
  }
}

let lastTs = 0;
let lastMode = '';
function loop(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.06, (ts - lastTs) / 1000);
  lastTs = ts;
  G.t += dt;
  if (G.mode !== lastMode) { lastMode = G.mode; updateHUD(); }
  update(dt);
  render();
  requestAnimationFrame(loop);
}

/* =========================================================
   부팅 · 입력 장치
   ========================================================= */
function boot() {
  loadGame();
  updateHUD();
  snapCamera();

  /* ---------------- D-Pad: 누르고 있는 방향 유지 + 슬라이드 ---------------- */
  const dpad = document.getElementById('dpad');
  let dpId = null, dpDir = null;
  function dpFromPoint(x, y) {
    const r = dpad.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return null;   /* 가운데 데드존 */
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
  }
  function dpTo(dir) {
    if (dir === dpDir) return;
    if (dpDir) releaseDir(dpDir);
    dpDir = dir;
    if (dir) pressDir(dir);
  }
  if (dpad) {
    dpad.addEventListener('pointerdown', e => {
      e.preventDefault();
      Snd.resume();
      try { dpad.setPointerCapture(e.pointerId); } catch (err) {}
      dpId = e.pointerId;
      const d = dpFromPoint(e.clientX, e.clientY);
      if (d) dpTo(d);
    });
    dpad.addEventListener('pointermove', e => {
      if (dpId == null || e.pointerId !== dpId) return;
      if (e.cancelable) e.preventDefault();
      const d = dpFromPoint(e.clientX, e.clientY);
      if (d) dpTo(d);
    });
    const dpEnd = () => { dpId = null; dpTo(null); };
    dpad.addEventListener('pointerup', dpEnd);
    dpad.addEventListener('pointercancel', dpEnd);
    dpad.addEventListener('lostpointercapture', dpEnd);
    window.addEventListener('pointerup', dpEnd);
    dpad.addEventListener('contextmenu', e => e.preventDefault());
  }

  const btnA = document.getElementById('btnA'), btnB = document.getElementById('btnB');
  let lastPointerAt = -1e9;
  window.addEventListener('pointerdown', () => { lastPointerAt = performance.now(); }, true);
  btnA.addEventListener('pointerdown', e => { e.preventDefault(); KEYSTATE.a = true; input('a'); });
  btnB.addEventListener('pointerdown', e => { e.preventDefault(); KEYSTATE.b = true; input('b'); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => {
    btnA.addEventListener(ev, () => { KEYSTATE.a = false; });
    btnB.addEventListener(ev, () => { KEYSTATE.b = false; });
  });
  window.addEventListener('pointerup', () => { KEYSTATE.a = false; KEYSTATE.b = false; });
  const sndBtn = document.getElementById('sbSnd');
  if (sndBtn) sndBtn.addEventListener('click', e => { e.preventDefault(); toggleSound(); });

  function menuTap(m) {
    Snd.resume();
    if (!['FIELD', 'MENU', 'PARTY', 'DEX', 'BAG', 'QUEST'].includes(G.mode)) return;
    if (G.dialog || G.scene) return;
    if (m === 'party') openParty();
    else if (m === 'dex') openDex();
    else if (m === 'bag') openBag();
    else if (m === 'quest') openQuest();
    else if (m === 'save') doSave();
  }
  document.querySelectorAll('[data-menu]').forEach(btn => {
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      menuTap(btn.dataset.menu);
    });
    /* 스크립트 click(스토어 미리보기 캡처 등)도 동작하게. 실제 터치 뒤의 click은 무시 */
    btn.addEventListener('click', e => {
      e.preventDefault();
      if (performance.now() - lastPointerAt < 700) return;
      menuTap(btn.dataset.menu);
    });
  });
  btnA.addEventListener('click', e => {
    e.preventDefault();
    if (performance.now() - lastPointerAt < 700) return;
    input('a');
  });

  const KEYMAP = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right',
    W: 'up', S: 'down', A: 'left', D: 'right',
    z: 'a', Z: 'a', Enter: 'a', ' ': 'a',
    x: 'b', X: 'b', Escape: 'b', Backspace: 'b',
  };
  window.addEventListener('keydown', e => {
    const act = KEYMAP[e.key];
    if (!act) return;
    e.preventDefault();
    if (act === 'a') KEYSTATE.a = true;
    if (act === 'b') KEYSTATE.b = true;
    if (DIRS[act]) { if (!e.repeat) pressDir(act); }
    else if (!e.repeat) input(act);
  });
  window.addEventListener('keyup', e => {
    const act = KEYMAP[e.key];
    if (!act) return;
    if (act === 'a') KEYSTATE.a = false;
    if (act === 'b') KEYSTATE.b = false;
    if (DIRS[act]) { e.preventDefault(); releaseDir(act); }
  });
  window.addEventListener('blur', () => { releaseAllDirs(); dpId = null; dpDir = null; });

  const wake = () => {
    Snd.resume();
    if (G.meta.sound) BGM.start(G.mode === 'BATTLE' ? 'battle' : (G.mode === 'FIELD' ? 'field' : ''));
  };
  window.addEventListener('pointerdown', wake, { once: true });
  window.addEventListener('keydown', wake, { once: true });

  G.mode = 'TITLE';
  requestAnimationFrame(loop);
}

boot();
