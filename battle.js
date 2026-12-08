/* =========================================================
   POCKET CAR — battle.js  (v7: 초반 경험치 가속 · 파티 경험치 분배)
   턴제 배틀 · 타격 연출(돌진·점멸·화면흔들림·파티클·데미지팝업) · 포획
   ========================================================= */

const B = {
  on: false,
  isWild: false,
  wild: null,
  trainer: null,
  trainerNpc: null,
  trainerId: null,
  enemyParty: [],
  eIdx: 0,
  pIdx: 0,
  gen: null,
  cmd: null,
  menu: 'action',
  cursor: 0,
  msg: [],
  msgName: null,
  msgHold: 0,
  waitA: false,
  waitT: 0,
  shown: { p: 1, e: 1 },
  trail: { p: 1, e: 1 },
  stage: { p: { atk: 0, def: 0, spd: 0 }, e: { atk: 0, def: 0, spd: 0 } },
  anim: { p: 0, e: 0, pBlink: 0, eBlink: 0, pFlash: 0, eFlash: 0 },
  lunge: null,
  knock: null,
  shake: null,
  hitstop: 0,
  fx: [],
  popups: [],
  hpPulse: { p: 0, e: 0 },
  thr: null,
  caught: false,
  escaped: false,
  over: false,
  introT: 0,
  playerIn: 0,
  enemyIn: 0,
  after: null,
  result: null,
  bg: 'route',
  legend: false,
};

function P() { return G.party[B.pIdx]; }
function E() { return B.enemyParty[B.eIdx]; }
function mOf(car) { return CARS_BY_ID[car.id]; }
function nm(car) { return mOf(car).name; }

/* ---------------- 시작 ---------------- */
function startWildBattle() {
  const map = mapOf();
  const table = map.enc;
  if (!table || !table.length) return;
  const total = table.reduce((a, b) => a + b.w, 0);
  let r = Math.random() * total;
  let row = table[0];
  for (const it of table) { r -= it.w; if (r <= 0) { row = it; break; } }
  const lv = rndInt(row.min, row.max);
  const car = newCar(row.id, lv);
  applyDiffToEnemy(car);
  flash('#ffffff', 0.3);
  beginBattle({ wild: car });
  Snd.play('encounter');
}

/* 난이도 '어려움': 적 스탯 ×1.15 (레벨·HP도 함께 재계산) */
function applyDiffToEnemy(car) {
  const boost = diffCfg().enemyBoost;
  if (boost === 1) { car.boost = 1; return car; }
  car.boost = boost;
  car.hpMax = statsOf(car).max;
  car.hp = car.hpMax;
  return car;
}

function startTrainerBattle(tid, npc, after) {
  const t = TRAINERS[tid];
  if (!t) return;
  if (G.flags['tr_' + tid]) {
    say(t.again || ['…또 붙어 볼래?'], { name: t.name });
    return;
  }
  const team = t.team.map(entry => {
    const id = entry.byStarter ? entry.byStarter[G.meta.starter] : entry.id;
    return applyDiffToEnemy(newCar(id, Math.max(2, entry.lv || 5)));
  });
  beginBattle({ trainer: t, team, npc, trainerId: tid, after });
  Snd.play('encounter');
}

function startLegendBattle(id, after) {
  const m = CARS_BY_ID[id];
  if (!m || !m.legend) return;
  const car = applyDiffToEnemy(newCar(id, m.lv || 34));
  flash('#ffe9a8', 0.5);
  beginBattle({ wild: car, legend: true, after });
  Snd.play('encounter');
}

function beginBattle(opts) {
  B.on = true;
  B.isWild = !!opts.wild;
  B.wild = opts.wild || null;
  B.legend = !!opts.legend;
  B.trainer = opts.trainer || null;
  B.trainerId = opts.trainerId || null;
  B.trainerNpc = opts.npc || null;
  B.enemyParty = opts.wild ? [opts.wild] : opts.team;
  B.eIdx = 0;
  B.pIdx = G.party.findIndex(c => c.hp > 0);
  if (B.pIdx < 0) B.pIdx = 0;
  B.shown = { p: P().hp, e: E().hp };
  B.trail = { p: P().hp, e: E().hp };
  B.stage = { p: { atk: 0, def: 0, spd: 0 }, e: { atk: 0, def: 0, spd: 0 } };
  B.anim = { p: 0, e: 0, pBlink: 0, eBlink: 0, pFlash: 0, eFlash: 0 };
  B.lunge = null; B.knock = null; B.shake = null;
  B.hitstop = 0;
  B.fx = []; B.popups = []; B.hpPulse = { p: 0, e: 0 };
  B.thr = null;
  B.caught = false; B.escaped = false; B.over = false;
  B.msg = []; B.msgName = null; B.msgPortrait = null; B.msgExpr = 'normal'; B.msgHold = 0;
  B.cmd = null; B.menu = 'action'; B.cursor = 0; B.waitA = false;
  B.introT = 0; B.playerIn = 0.5; B.enemyIn = 0.5;
  B.after = opts.after || null;
  B.result = null;
  B.bg = (MAPS[G.mapId] || {}).kind || 'route';
  G.mode = 'BATTLE';
  G.scene = null;
  Snd.resume();
  B.gen = battleSeq();
  bNext();
}

/* ---------------- 진행 엔진 ---------------- */
function bNext(val) {
  if (!B.gen) return;
  let r = B.gen.next(val);
  let guard = 0;
  while (!r.done && guard++ < 600) {
    const c = r.value;
    if (c.t === 'msg') {
      B.msgPortrait = (typeof portraitKindFor === 'function') ? portraitKindFor(c.name) : null;
      B.msg = wrapLines(c.text, B.msgPortrait ? 170 : 206, 11);
      B.msgName = c.name || null;
      B.waitA = true;
      B.cmd = c;
      B.msgHold = c.hold ? c.hold / 1000 : 0;
      return;
    }
    if (c.t === 'wait') {
      B.waitT = (c.ms || 300) / 1000;
      B.cmd = c;
      return;
    }
    if (c.t === 'fx') {
      applyFx(c.name, c.data || {});
      r = B.gen.next();
      continue;
    }
    if (c.t === 'ask') {
      B.cmd = c;
      B.menu = c.kind;
      B.cursor = 0;
      return;
    }
    r = B.gen.next();
  }
  finishBattle();
}

/* ---------------- 이펙트 ---------------- */
function pushParticle(p) { if (B.fx.length < 160) B.fx.push(p); }

function burst(kind, cx, cy, n, opt) {
  opt = opt || {};
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2);
    const sp = rnd(opt.spd0 || 30, opt.spd1 || 90);
    pushParticle({
      kind,
      x: cx + rnd(-4, 4), y: cy + rnd(-4, 4),
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.lift || 0),
      t: 0, dur: rnd(opt.dur0 || 0.22, opt.dur1 || 0.5),
      size: opt.size || rnd(1, 3),
      color: opt.color || '#ffffff',
      grav: opt.grav == null ? 60 : opt.grav,
    });
  }
}

function applyFx(name, d) {
  d = d || {};
  if (name === 'lunge') {
    B.lunge = { side: d.side, t: 0, dur: 0.26, dist: d.side === 'p' ? 20 : 16 };
  }
  if (name === 'impact') {
    const side = d.side;               /* 맞는 쪽 */
    const type = d.type || 'sport';
    const crit = !!d.crit;
    const eff = d.tm > 1;
    const x = side === 'e' ? 188 : 56;
    const y = side === 'e' ? 36 : 76;

    if (side === 'e') { B.anim.e = 0.42; B.anim.eBlink = 0.34; B.anim.eFlash = 0.12; B.knock = { side: 'e', t: 0, dur: 0.3, dist: 8 }; }
    else { B.anim.p = 0.42; B.anim.pBlink = 0.34; B.anim.pFlash = 0.12; B.knock = { side: 'p', t: 0, dur: 0.3, dist: 8 }; }
    B.hpPulse[side] = 0.4;
    B.hitstop = crit ? 0.12 : (eff ? 0.09 : 0.06);

    const mag = crit ? 5.5 : (eff ? 4.2 : 2.6);
    B.shake = { t: 0, dur: crit ? 0.42 : 0.3, mag };

    Snd.impact(type, crit || eff);

    /* 타입별 파티클 */
    pushParticle({ kind: 'ring', x, y, t: 0, dur: 0.34, size: crit ? 26 : 18, color: crit ? '#ffe28a' : '#ffffff', grav: 0 });
    pushParticle({ kind: 'slash', x, y, t: 0, dur: 0.24, size: crit ? 30 : 22, color: '#ffffff', grav: 0, rot: rnd(-0.5, 0.5) });
    if (type === 'sport') {
      burst('puff', x, y, 6, { color: '#c9ccd4', spd1: 46, dur1: 0.55, size: 3, grav: -16 });
      burst('spark', x, y, 12, { color: '#ffe9a8', spd1: 150, size: 2 });
    } else if (type === 'muscle') {
      burst('flame', x, y, 10, { color: '#ff9a3c', spd1: 80, lift: 26, dur1: 0.5, size: 3 });
      burst('puff', x, y, 5, { color: '#6a5a50', spd1: 40, dur1: 0.65, size: 3, grav: -22 });
    } else if (type === 'offroad') {
      burst('chunk', x, y, 12, { color: '#b0925f', spd1: 100, lift: 40, dur1: 0.6, size: 2 });
      burst('puff', x, y, 5, { color: '#c9b48c', spd1: 38, dur1: 0.6, size: 3, grav: -10 });
    } else if (type === 'classic') {
      burst('spark', x, y, 12, { color: '#ffffff', spd1: 130, size: 2 });
      burst('spark', x, y, 6, { color: '#e8c86a', spd1: 90, size: 2 });
    } else {
      burst('bolt', x, y, 5, { color: '#8ae6ff', spd1: 40, dur1: 0.3 });
      burst('spark', x, y, 12, { color: '#d8f6ff', spd1: 160, size: 2 });
    }
    if (crit) {
      burst('star', x, y, 6, { color: '#ffe28a', spd1: 110, dur1: 0.5 });
      B.popups.push({ text: 'CRITICAL!', x, y: y - 40, t: 0, dur: 1.15, color: '#ffd34a', size: 10 });
    }
    if (d.dmg != null) {
      B.popups.push({ text: '-' + d.dmg, x, y: y - 16, t: 0, dur: 1.0, color: crit ? '#ffd34a' : '#ffffff', size: crit ? 16 : 14 });
    }
    if (eff) {
      // 효과 문구는 메시지창에서 처리
    }
  }
  if (name === 'miss') {
    B.popups.push({ text: 'MISS', x: d.side === 'e' ? 188 : 56, y: d.side === 'e' ? 30 : 70, t: 0, dur: 0.8, color: '#d8dce4', size: 11 });
  }
  if (name === 'send') { B.playerIn = 0.55; }
  if (name === 'enemySend') { B.enemyIn = 0.55; }
  if (name === 'legendIn') {
    burst('star', 188, 40, 18, { color: '#ffe28a', spd1: 130, dur1: 0.95, lift: 22, grav: -22 });
    burst('spark', 188, 46, 20, { color: '#fff6c8', spd1: 170, size: 2 });
    pushParticle({ kind: 'ring', x: 188, y: 44, t: 0, dur: 0.85, size: 48, color: '#ffe28a', grav: 0 });
    pushParticle({ kind: 'ring', x: 188, y: 44, t: 0, dur: 1.1, size: 30, color: '#ffffff', grav: 0 });
    B.shake = { t: 0, dur: 0.55, mag: 4 };
    B.anim.eFlash = 0.22;
    Snd.play('badge');
  }
  if (name === 'thr') { B.thr = { t: 0, dur: 0.5, mode: 'fly', shake: 0 }; }
  if (name === 'shake') { if (B.thr) { B.thr.mode = 'shake'; B.thr.shake = (B.thr.shake || 0) + 1; B.shake = { t: 0, dur: 0.18, mag: 2 }; } }
  if (name === 'caught') {
    if (B.thr) B.thr.mode = 'caught';
    burst('star', 188, 40, 10, { color: '#ffe28a', spd1: 100, dur1: 0.6 });
  }
  if (name === 'out') { B.thr = null; }
  if (name === 'heal') {
    burst('star', 56, 70, 8, { color: '#8ef0a8', spd0: 10, spd1: 40, lift: 30, dur1: 0.7, grav: -30 });
  }
  if (name === 'buff') {
    burst('star', d.side === 'e' ? 188 : 56, d.side === 'e' ? 36 : 76, 8, { color: '#f5d76e', spd1: 60, lift: 30, dur1: 0.7, grav: -20 });
  }
}

/* ---------------- 종료 ---------------- */
function finishBattle() {
  B.on = false;
  B.gen = null;
  B.cmd = null;
  G.mode = 'FIELD';
  saveAll();
  updateHUD();
  if (B.result === 'win' && B.trainer && B.trainerId === 'champ') {
    BGM.stop();
    runScene('ending');
    return;
  }
  BGM.start('field');
  const cb = B.after;
  const res = B.result;
  B.after = null;
  if (cb) cb(res);
}

function battleTick(dt) {
  if (!B.on) return;
  B.introT += dt;

  const dtA = B.hitstop > 0 ? 0 : dt;
  if (B.hitstop > 0) B.hitstop = Math.max(0, B.hitstop - dt);

  if (B.anim.p > 0) B.anim.p = Math.max(0, B.anim.p - dtA);
  if (B.anim.e > 0) B.anim.e = Math.max(0, B.anim.e - dtA);
  if (B.anim.pBlink > 0) B.anim.pBlink = Math.max(0, B.anim.pBlink - dtA);
  if (B.anim.eBlink > 0) B.anim.eBlink = Math.max(0, B.anim.eBlink - dtA);
  if (B.anim.pFlash > 0) B.anim.pFlash = Math.max(0, B.anim.pFlash - dt);
  if (B.anim.eFlash > 0) B.anim.eFlash = Math.max(0, B.anim.eFlash - dt);
  if (B.hpPulse.p > 0) B.hpPulse.p = Math.max(0, B.hpPulse.p - dt);
  if (B.hpPulse.e > 0) B.hpPulse.e = Math.max(0, B.hpPulse.e - dt);
  if (B.playerIn > 0) B.playerIn = Math.max(0, B.playerIn - dt);
  if (B.enemyIn > 0) B.enemyIn = Math.max(0, B.enemyIn - dt);
  if (B.lunge) { B.lunge.t += dt; if (B.lunge.t >= B.lunge.dur) B.lunge = null; }
  if (B.knock) { B.knock.t += dt; if (B.knock.t >= B.knock.dur) B.knock = null; }
  if (B.shake) { B.shake.t += dt; if (B.shake.t >= B.shake.dur) B.shake = null; }
  if (B.thr) { B.thr.t += dt; }

  for (let i = B.fx.length - 1; i >= 0; i--) {
    const p = B.fx[i];
    p.t += dt;
    if (p.kind !== 'ring' && p.kind !== 'bolt' && p.kind !== 'slash') {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.grav || 0) * dt;
    } else if (p.kind === 'bolt') {
      p.x += p.vx * dt * 0.2; p.y += p.vy * dt * 0.2;
    }
    if (p.t >= p.dur) B.fx.splice(i, 1);
  }
  for (let i = B.popups.length - 1; i >= 0; i--) {
    B.popups[i].t += dt;
    if (B.popups[i].t >= B.popups[i].dur) B.popups.splice(i, 1);
  }

  /* HP 표시: 빠르게 따라가고, 잔상(trail)이 천천히 따라온다 */
  const pa = P(), ea = E();
  if (pa) {
    B.shown.p = lerp(B.shown.p, Math.max(0, pa.hp), 1 - Math.pow(0.00002, dtA));
    B.trail.p = lerp(B.trail.p, B.shown.p, 1 - Math.pow(0.06, dtA));
  }
  if (ea) {
    B.shown.e = lerp(B.shown.e, Math.max(0, ea.hp), 1 - Math.pow(0.00002, dtA));
    B.trail.e = lerp(B.trail.e, B.shown.e, 1 - Math.pow(0.06, dtA));
  }

  if (B.cmd && B.cmd.t === 'wait') {
    B.waitT -= dt;
    if (B.waitT <= 0) { const c = B.cmd; B.cmd = null; bNext(); }
  } else if (B.cmd && B.cmd.t === 'msg' && B.msgHold > 0) {
    B.msgHold -= dt;
    if (B.msgHold <= 0) { B.cmd = null; B.waitA = false; bNext(); }
  }
}

function battleInput(act) {
  if (!B.on) return;
  if (B.cmd && B.cmd.t === 'msg') {
    if (act === 'a' || act === 'b') { B.cmd = null; B.waitA = false; B.msgHold = 0; bNext(); }
    return;
  }
  if (!B.cmd || B.cmd.t !== 'ask') return;
  const kind = B.cmd.kind;
  const n = askCount(kind);

  if (kind === 'action') {
    if (act === 'left' && B.cursor % 2 === 1) { B.cursor--; Snd.play('cursor'); }
    else if (act === 'right' && B.cursor % 2 === 0) { B.cursor++; Snd.play('cursor'); }
    else if (act === 'up' && B.cursor >= 2) { B.cursor -= 2; Snd.play('cursor'); }
    else if (act === 'down' && B.cursor < 2) { B.cursor += 2; Snd.play('cursor'); }
    else if (act === 'a') {
      Snd.play('select');
      const map = ['fight', 'key', 'swap', 'run'];
      B.cmd = null;
      bNext(map[B.cursor]);
    }
    return;
  }

  if (act === 'up') { B.cursor = (B.cursor - 1 + n) % n; Snd.play('cursor'); return; }
  if (act === 'down') { B.cursor = (B.cursor + 1) % n; Snd.play('cursor'); return; }
  if (act === 'b') { Snd.play('cancel'); B.cmd = null; bNext('__back'); return; }
  if (act === 'a') {
    Snd.play('select');
    let val = B.cursor;
    if (kind === 'key') val = keyChoices()[B.cursor] ? keyChoices()[B.cursor].id : '__back';
    if (kind === 'item') val = itemChoices()[B.cursor] ? itemChoices()[B.cursor].id : '__back';
    B.cmd = null;
    bNext(val);
  }
}

function askCount(kind) {
  if (kind === 'action') return 4;
  if (kind === 'move') return 4;
  if (kind === 'party') return G.party.length;
  if (kind === 'key') return Math.max(1, keyChoices().length);
  if (kind === 'item') return Math.max(1, itemChoices().length);
  return 1;
}

function keyChoices() {
  const out = [];
  Object.entries(G.bag.keys).forEach(([k, v]) => { if (v > 0) out.push({ id: k, n: v }); });
  return out;
}
function itemChoices() {
  const out = [];
  if (G.bag.items.booster > 0) out.push({ id: 'booster' });
  if (G.bag.items.tune > 0) out.push({ id: 'tune' });
  if (G.bag.items.fuel > 0) out.push({ id: 'fuel' });
  return out;
}

/* ---------------- 시나리오 ---------------- */
function msg(text, name, hold) { return { t: 'msg', text, name, hold }; }
function wait(ms) { return { t: 'wait', ms }; }
function ask(kind) { return { t: 'ask', kind }; }
function fx(name, data) { return { t: 'fx', name, data: data || {} }; }

function stageMul(s) { return s >= 0 ? 1 + s * 0.35 : 1 / (1 - s * 0.3); }

function calcDamage(atkCar, defCar, move, sA, sD, atkSide) {
  const dm = mOf(defCar);
  const as = statsOf(atkCar), ds = statsOf(defCar);
  const A = as.atk * stageMul(sA.atk);
  const D = ds.def * stageMul(sD.def);
  const base = ((2 * atkCar.lv / 5 + 2) * move.p * (A / D)) / 50 + 2;
  const tm = typeMult(move.t, dm.type);
  let dmg = base * tm;
  const crit = Math.random() < 1 / 16;
  if (crit) dmg *= 1.5;
  dmg *= rnd(0.86, 1);
  if (atkSide === 'e' && diffCfg().enemyAtk !== 1) dmg *= diffCfg().enemyAtk;   /* 쉬움: 적 공격력 0.75 */
  return { dmg: Math.max(1, Math.floor(dmg)), tm, crit };
}

function* useMoveGen(side, moveIdx) {
  const attacker = side === 'p' ? P() : E();
  const defender = side === 'p' ? E() : P();
  const am = mOf(attacker);
  const mv = MOVES[am.moves[moveIdx]] || MOVES[am.moves[0]];
  const stA = B.stage[side], stD = B.stage[side === 'p' ? 'e' : 'p'];
  const defSide = side === 'p' ? 'e' : 'p';

  yield msg(`${nm(attacker)}의 ${mv.n}!`, null, 620);

  if (mv.p === 0) {
    if (mv.e === 'heal') {
      const amount = Math.floor(statsOf(attacker).max * 0.34);
      attacker.hp = Math.min(statsOf(attacker).max, attacker.hp + amount);
      Snd.play('heal');
      yield fx('heal');
      yield wait(260);
      yield msg(`${eun(nm(attacker))} 정비되어 ${amount} 회복했다!`, null, 820);
    } else if (mv.e === 'atk+') {
      stA.atk = Math.min(2, stA.atk + 1);
      Snd.play('levelup');
      yield fx('buff', { side });
      yield wait(220);
      yield msg(`${nm(attacker)}의 출력이 올라갔다!`, null, 800);
    } else if (mv.e === 'def+') {
      stA.def = Math.min(2, stA.def + 1);
      Snd.play('levelup');
      yield fx('buff', { side });
      yield wait(220);
      yield msg(`${nm(attacker)}의 차체가 단단해졌다!`, null, 800);
    } else if (mv.e === 'spd+') {
      stA.spd = Math.min(2, stA.spd + 1);
      Snd.play('levelup');
      yield fx('buff', { side });
      yield wait(220);
      yield msg(`${nm(attacker)}의 회전이 가벼워졌다!`, null, 800);
    }
    return;
  }

  /* 빗나감 */
  if (Math.random() * 100 > mv.a) {
    Snd.play('weakhit');
    yield fx('lunge', { side });
    yield wait(150);
    yield fx('miss', { side: defSide });
    Snd.play('escape');
    yield wait(180);
    yield msg('하지만 빗나갔다!', null, 700);
    return;
  }

  const { dmg, tm, crit } = calcDamage(attacker, defender, mv, stA, stD, side);

  /* 돌진 → 임팩트 */
  Snd.play('swing');
  yield fx('lunge', { side });
  yield wait(150);

  defender.hp = Math.max(0, defender.hp - dmg);
  yield fx('impact', { side: defSide, type: mv.t, dmg, crit, tm });
  yield wait(crit ? 420 : 320);

  if (crit) yield msg('급소를 맞았다!', null, 620);
  if (tm > 1) yield msg('효과가 굉장했다!', null, 640);
  else if (tm < 1 && Math.random() < 0.75) yield msg('효과가 별로인 것 같다...', null, 640);
  yield msg(`${eun(nm(defender))} ${dmg}의 데미지를 입었다!`, null, 780);

  if (mv.drain && dmg > 0) {
    const heal = Math.floor(dmg * mv.drain);
    attacker.hp = Math.min(statsOf(attacker).max, attacker.hp + heal);
    yield msg(`${eun(nm(attacker))} ${eul(String(heal))} 회수했다!`, null, 760);
  }
}

function* faintCheckGen(side) {
  const car = side === 'p' ? P() : E();
  if (car.hp > 0) return false;
  Snd.play('faint');
  B.shake = { t: 0, dur: 0.35, mag: 3 };
  yield msg(`${eun(nm(car))} 쓰러졌다!`, null, 900);
  return true;
}

function* battleSeq() {
  BGM.start(B.trainer && B.trainer.boss ? 'tension' : 'battle');
  const ea = E();
  dexSee(ea.id);
  const mn = mOf(ea);

  yield fx('enemySend');
  yield wait(240);

  if (B.legend) {
    yield fx('legendIn');
    yield wait(280);
    const kind = (MAPS[G.mapId] || {}).kind;
    const hush = kind === 'offroad' ? '…공기가 무거워진다. 흙먼지마저 멈추었다.'
      : (kind === 'circuit' || kind === 'champion') ? '…공기가 무거워진다. 관중석이 일제히 조용해졌다.'
      : '…공기가 무거워진다. 풀숲의 벌레 소리도 멈추었다.';
    yield msg(hush, null, 900);
    yield msg(`전설의 ${iGa(mn.name)} 모습을 드러냈다!`);
    yield msg(`Lv.${ea.lv} · 도감 [전설] 등록`, null, 900);
  } else if (B.isWild) {
    yield msg(`앗! 야생 ${iGa(mn.name)} 튀어나왔다!`);
  } else {
    for (const line of (B.trainer.intro || [])) yield msg(line, B.trainer.name);
    yield msg(`${B.trainer.name}의 ${iGa(mn.name)} 나왔다!`, null, 900);
  }
  yield fx('send');
  yield msg(`가자, ${nm(P())}!`, null, 780);

  while (true) {
    let acted = false;
    while (!acted) {
      const act = yield ask('action');
      if (act === '__back') continue;

      if (act === 'fight') {
        const mi = yield ask('move');
        if (mi === '__back') continue;
        yield* useMoveGen('p', mi);
        acted = true;
      } else if (act === 'key') {
        const k = yield ask('key');
        if (k === '__back') continue;
        yield* catchGen(k);
        acted = true;
        if (B.caught) { yield* winAfterCatchGen(); return; }
      } else if (act === 'swap') {
        const idx = yield ask('party');
        if (idx === '__back') continue;
        if (idx === B.pIdx) { yield msg('이미 나와 있는 자동차다!', null, 700); continue; }
        if (G.party[idx].hp <= 0) { yield msg('기가 빠진 자동차는 나올 수 없다!', null, 700); continue; }
        yield* swapGen(idx);
        acted = true;
      } else if (act === 'bag') {
        const it = yield ask('item');
        if (it === '__back') continue;
        const used = yield* itemGen(it);
        if (!used) continue;
        acted = true;
      } else if (act === 'run') {
        if (!B.isWild) { yield msg('트레이너 배틀에서는 도망칠 수 없다!', null, 760); continue; }
        const ps = statsOf(P()).spd, es = statsOf(E()).spd;
        const ok = Math.random() < clamp(0.35 + (ps - es) / 60, 0.1, 0.95);
        if (ok) {
          Snd.play('escape');
          B.result = 'run';
          yield msg(B.legend ? '전설의 카는 모습을 감추었다… 다시 찾아오자.' : '무사히 도망쳤다!');
          B.escaped = true;
          return;
        }
        yield msg('도망치지 못했다!', null, 760);
        acted = true;
      }
    }

    /* ---- 적 기절 확인 ---- */
    if (E().hp <= 0) {
      const done = yield* enemyFaintGen();
      if (done) return;
    }

    /* ---- 적 턴 ---- */
    if (!B.caught && B.on) {
      const movi = enemyChoose();
      yield* useMoveGen('e', movi);
      if (P().hp <= 0) {
        const ko = yield* playerFaintGen();
        if (ko) return;
      }
    }
  }
}

/* ---------------- 적 AI ----------------
   상성·결정타·버프·회복의 기대값을 점수로 비교해 고른다.
   일반 적은 실수 섞임(aiSkill), 관장·보스는 더 정확하게 최선수를 고른다.
*/
function moveDamageEst(mv, atkLv, atkStat, defStat, defType) {
  const base = ((2 * atkLv / 5 + 2) * mv.p * (atkStat / Math.max(1, defStat))) / 50 + 2;
  const tm = typeMult(mv.t, defType);
  const acc = (typeof mv.a === 'number' ? mv.a : 100) / 100;
  return base * tm * acc * 0.93;      /* 난수 평균(0.86~1.0) 반영 */
}

function enemyChoose() {
  const e = E();
  const p = P();
  const mE = mOf(e), mP = mOf(p);
  const moves = mE.moves;
  const eSt = statsOf(e), pSt = statsOf(p);
  const stE = B.stage.e, stP = B.stage.p;
  const hpF = e.hp / Math.max(1, eSt.max);
  const boss = !!(B.trainer && (B.trainer.badge || B.trainer.boss));
  const skill = clamp(diffCfg().aiSkill + (boss ? 0.12 : 0), 0, 0.97);
  const atkNow = eSt.atk * stageMul(stE.atk);
  const defNow = pSt.def * stageMul(stP.def);
  const pMax = Math.max(1, pSt.max);

  const list = [];
  moves.forEach((id, i) => {
    const mv = MOVES[id];
    if (!mv) return;
    let s = -1, dmgMove = false;
    if (mv.p > 0) {
      dmgMove = true;
      const est = moveDamageEst(mv, e.lv, atkNow, defNow, mP.type);
      s = est / pMax;
      if (est >= p.hp) s += 1.0;                     /* 결정타를 노린다 */
      if (typeMult(mv.t, mP.type) > 1) s += 0.06;    /* 상성 유리 */
    } else if (mv.e === 'heal') {
      s = hpF < 0.5 ? (0.34 * (1 - hpF)) * 1.9 : -1;
    } else if (mv.e === 'atk+' || mv.e === 'def+' || mv.e === 'spd+') {
      const stage = mv.e === 'atk+' ? stE.atk : mv.e === 'def+' ? stE.def : stE.spd;
      if (stage >= 2) s = -1;
      else if (hpF > 0.62) s = (mv.e === 'atk+' ? 0.3 : 0.26) - stage * 0.08;
      else s = 0.02;
    }
    list.push({ i, s, dmgMove });
  });
  if (!list.length) return 0;

  /* 최선수 선택 비율(skill), 나머지는 가중치 무작위 */
  const best = list.reduce((a, b) => (b.s > a.s ? b : a), list[0]);
  if (best.s > 0 && Math.random() < skill) return best.i;

  const pool = list.filter(o => o.dmgMove && o.s > 0);
  if (!pool.length) {
    const any = list.filter(o => o.s > 0);
    return any.length ? pick(any).i : rndInt(0, moves.length - 1);
  }
  const total = pool.reduce((a, b) => a + Math.max(0.05, b.s), 0);
  let r = Math.random() * total;
  for (const o of pool) { r -= Math.max(0.05, o.s); if (r <= 0) return o.i; }
  return pool[0].i;
}

function* swapGen(idx) {
  yield msg(`돌아와, ${nm(P())}!`, null, 640);
  B.pIdx = idx;
  B.shown.p = P().hp;
  B.trail.p = P().hp;
  B.stage.p = { atk: 0, def: 0, spd: 0 };
  yield fx('send');
  yield msg(`가자, ${nm(P())}!`, null, 660);
}

function* itemGen(id) {
  const car = P();
  const item = id === 'booster'
    ? { name: '부스터', heal: 30 }
    : (id === 'fuel' ? { name: '고급 연료', heal: 999 } : { name: '풀튠 키트', heal: 999 });
  if (G.bag.items[id] <= 0) { yield msg('그 아이템이 없다!', null, 700); return false; }
  if (car.hp >= statsOf(car).max) { yield msg('HP가 이미 가득하다!', null, 700); return false; }
  G.bag.items[id]--;
  savePart('bag');
  car.hp = Math.min(statsOf(car).max, car.hp + item.heal);
  Snd.play('heal');
  yield fx('heal');
  yield msg(`${eul(item.name)} 사용했다! ${nm(car)}의 HP가 회복됐다.`, null, 860);
  return true;
}

/* ---------------- 포획 ---------------- */
const KEY_INFO = {
  basic: { n: '일반 차키', mult: 1.0 },
  turbo: { n: '터보 키', mult: 1.75 },
  master: { n: '마스터 키', mult: 14 },
};

function catchChance(kind) {
  const e = E();
  const mx = statsOf(e).max;
  const hpF = (3 * mx - 2 * e.hp) / (3 * mx);
  const mult = KEY_INFO[kind].mult;
  let c = mOf(e).catch * hpF * mult;
  const lvAdj = clamp(1 + (P().lv - e.lv) * 0.03, 0.6, 1.3);
  c *= lvAdj;
  /* 초반 파티 모으기 보정 — Lv.13부터는 없음 (최대 1.2배) */
  if (P().lv < 13) c *= clamp(1 + (13 - P().lv) * 0.025, 1, 1.2);
  return clamp(c, 0.02, 0.95);
}

function* catchGen(kind) {
  if (G.bag.keys[kind] <= 0) { yield msg('그 차키가 없다!', null, 700); return; }
  G.bag.keys[kind]--;
  savePart('bag');
  updateHUD();

  Snd.play('throw');
  yield msg(`${eul(KEY_INFO[kind].n)} 던졌다!`, null, 560);
  yield fx('thr');
  yield wait(560);

  const chance = catchChance(kind);
  const per = Math.pow(chance, 1 / 3);
  let shakes = 0;
  for (let i = 0; i < 3; i++) {
    if (Math.random() < per) shakes++;
    else break;
  }

  for (let i = 0; i < Math.max(1, shakes); i++) {
    Snd.play('shake');
    yield fx('shake');
    yield wait(430);
    yield msg(shakes >= 3 && i === shakes - 1 ? '...' : '...흔들렸다!', null, 320);
  }

  if (shakes >= 3) {
    B.caught = true;
    B.result = 'catch';
    Snd.play('catch');
    yield fx('caught');
    yield wait(420);
    const car = E();
    car.boost = 1;                     /* 난이도 보정은 야생 한정 — 잡힌 차에는 남기지 않는다 */
    car.hpMax = statsOf(car).max;
    car.hp = Math.min(car.hp, car.hpMax);
    const where = addCaught(car);
    dexCatch(car.id);
    yield msg(`잡았다! ${eul(nm(car))} 얻었다!`);
    if (B.legend) {
      G.story['legend_' + car.id] = true;
      saveStory();
      savePart('meta');
      syncLegendFlags();
      Snd.play('badge');
      yield msg('전설의 카가 주인을 인정했다! 도감에 [전설]로 기록됐다.');
      const n = legendsCaught();
      if (n >= 3) {
        yield msg('차박사(무전): 세 대가 모두…! 챔피언 서킷으로 오게. 마지막 이야기를 하지.', null, 1300);
        toast('전설 3대 완성 · 챔피언 서킷으로!', 3.2);
      } else {
        yield msg(`차박사(무전): 전설이 ${n}대째군. 나머지 심장도 부탁하네.`, null, 1100);
      }
      toast('전설의 카 획득!', 2.8);
    }
    if (where === 'storage') yield msg('파티가 가득 차서 차고에 보관했다.', null, 900);
    savePart('party'); savePart('storage'); savePart('dex');
    updateHUD();
  } else {
    Snd.play('escape');
    yield fx('out');
    yield msg(`아앗! ${iGa(nm(E()))} 차키를 튕겨냈다!`, null, 860);
  }
}

function addCaught(car) {
  if (G.party.length < 6) { G.party.push(car); return 'party'; }
  if (G.storage.length < 90) { G.storage.push(car); return 'storage'; }
  return 'full';
}

/* ---------------- 경험치 지급 ----------------
   • 기절한 매 적 차량마다 지급 (트레이너전은 1.3배)
   • 레벨 차이 보정: 상대가 높으면 추가, 낮으면 완만하게 감소(-2레벨까지 0.93)
   • 초반(Lv.16 미만) 가속: 2~3판마다 레벨업이 되도록 획득량 상향
   • 난이도 '쉬움'은 획득 EXP ×1.45
*/
function expGainFor(car, opts) {
  opts = opts || {};
  const lv = car.lv;
  const f = clamp(0.34 - 0.011 * lv, 0.135, 0.34);
  const yieldF = expYield(mOf(car)) / 30;
  let e = expBase(lv) * f * yieldF;
  if (opts.bonus) e *= opts.bonus;
  const diff = lv - P().lv;
  e *= diff >= 0
    ? clamp(1 + diff * 0.05, 1, 1.6)
    : clamp(1 + diff * 0.035, 0.55, 1);     /* 약한 상대를 잡아도 급감하지 않게(완만) */
  e *= earlyExpMult(P().lv);
  e *= diffCfg().expGain;
  return Math.max(5, Math.floor(e));
}

/* 경험치 적립 · 레벨업 처리 (연출은 호출한 쪽에서) — 레벨업한 레벨 목록을 돌려준다 */
function addExpTo(car, exp) {
  const ups = [];
  car.exp = (car.exp || 0) + exp;
  while (car.exp >= expNeed(car.lv, gradeOf(mOf(car))) && car.lv < 60) {
    car.exp -= expNeed(car.lv, gradeOf(mOf(car)));
    car.lv++;
    const oldMax = car.hpMax;
    car.hpMax = maxHpOf(mOf(car), car.lv);
    car.hp = Math.min(car.hpMax, car.hp + (car.hpMax - oldMax));
    ups.push(car.lv);
  }
  return ups;
}

/* 파티 대기 차량(기절하지 않은 hp>0)도 경험치 35%를 나누어 받는다 — 학습장치 */
function* partyShareGen(base) {
  const others = G.party.filter(c => c !== P() && c.hp > 0);
  if (!others.length || !(base > 0)) return;
  const share = Math.max(3, Math.floor(base * PARTY_EXP_SHARE));
  const ups = [];
  for (const c of others) {
    if (addExpTo(c, share).length) ups.push(`${nm(c)} Lv.${c.lv}`);
  }
  savePart('party');
  yield msg('파티의 다른 차들도 경험치를 나누어 얻었다!', null, 720);
  if (ups.length) {
    Snd.play('levelup');
    yield msg(`${ups.join(' · ')} 레벨업!`, null, 900);
  }
}

function* winAfterCatchGen() {
  const exp = expGainFor(E());
  yield msg(`${eun(nm(P()))} ${exp}의 경험치를 얻었다!`, null, 780);
  yield* gainExpGen(P(), exp);
  yield* partyShareGen(exp);
}

/* ---------------- 기절 · 승패 ---------------- */
function* enemyFaintGen() {
  const exp = expGainFor(E(), { bonus: B.trainer ? 1.3 : 1 });
  yield* faintCheckGen('e');
  if (B.legend) yield msg('전설의 카는 쓰러지지 않았다. 언젠가 다시 모습을 드러낼 것이다.', null, 1000);
  BGM.stop();
  Snd.play('victory');

  /* 매 적 차량마다 경험치 */
  yield msg(`${eun(nm(P()))} ${exp}의 경험치를 얻었다!`, null, 760);
  yield* gainExpGen(P(), exp);
  yield* partyShareGen(exp);

  const money = B.isWild ? Math.round(E().lv * 9 * diffCfg().prize) : 0;

  if (B.trainer && B.eIdx < B.enemyParty.length - 1) {
    B.eIdx++;
    B.shown.e = E().hp;
    B.trail.e = E().hp;
    B.stage.e = { atk: 0, def: 0, spd: 0 };
    dexSee(E().id);
    yield fx('enemySend');
    yield msg(`${eun(B.trainer.name)} ${eul(nm(E()))} 내보냈다!`, null, 880);
    BGM.start(B.trainer.boss ? 'tension' : 'battle');
    return false;
  }

  if (money > 0) {
    G.bag.credits += money;
    savePart('bag');
    Snd.play('money');
    yield msg(`상금으로 ${money} 크레딧을 받았다!`, null, 760);
    updateHUD();
  }

  if (B.trainer) {
    B.result = 'win';
    for (const line of (B.trainer.out || [])) yield msg(line, B.trainer.name);
    const prize = Math.round(B.trainer.prize * diffCfg().prize);
    G.bag.credits += prize;
    savePart('bag');
    Snd.play('money');
    yield msg(`승리 상금 ${prize} 크레딧!`, null, 900);
    G.flags['tr_' + B.trainerId] = true;
    if (B.trainer.badge) {
      G.story['badge' + B.trainer.badge] = true;
      G.meta.badges = (G.meta.badges || 0) + 1;
      Snd.play('badge');
      yield msg(`${BADGE_NAMES[B.trainer.badge] || '배지'}${eul('')} 받았다!`, null, 1000);
    }
    if (B.trainerId === 'champ') {
      G.meta.champion = true;
      G.story.champDone = true;
      yield msg('챔피언을 이겼다! 포켓카 마스터가 되었다!');
    }
    if (B.trainerNpc) G.flags['off_' + B.trainerNpc.id] = true;
    saveStory();
    savePart('meta');
    updateHUD();
  } else {
    B.result = 'win';
  }
  return true;
}

function* gainExpGen(car, exp) {
  const ups = addExpTo(car, exp);
  B.shown.p = car.hp;
  B.trail.p = car.hp;
  for (const lv of ups) {
    Snd.play('levelup');
    yield msg(`${eun(nm(car))} 레벨 ${lv}${josa(String(lv), ['이', '가'])} 되었다!`, null, 1000);
    yield fx('buff', { side: 'p' });
    yield wait(200);
  }
  savePart('party');
}

function* playerFaintGen() {
  yield* faintCheckGen('p');
  const alive = G.party.map((c, i) => ({ c, i })).filter(o => o.c.hp > 0);
  if (alive.length) {
    yield msg('다음 자동차를 내보내자!');
    let idx = yield ask('party');
    while (G.party[idx].hp <= 0 || idx === B.pIdx) {
      yield msg('기가 빠진 자동차는 나올 수 없다!', null, 640);
      idx = yield ask('party');
    }
    B.pIdx = idx;
    B.shown.p = P().hp;
    B.trail.p = P().hp;
    yield fx('send');
    yield msg(`가자, ${nm(P())}!`, null, 700);
    return false;
  }
  B.result = 'lose';
  yield msg('더 이상 싸울 자동차가 없다...');
  yield msg('눈앞이 깜깜해졌다!');
  healParty();
  G.bag.credits = Math.max(0, G.bag.credits - 300);
  const sp = MAPS.town.spawn;
  G.mapId = 'town';
  G.player.x = sp.x; G.player.y = sp.y; G.player.dir = 'down';
  G.player.moving = null;
  snapCamera();
  saveAll();
  updateHUD();
  return true;
}

/* ---------------- 배틀 화면 ---------------- */
const BG_PAL = {
  circuit: { sky1: '#7fc0d8', sky2: '#c8e8ee', hill: '#a8dcc8', ground: '#7cb066', road: '#6d7280', edge: '#868ca0', dash: '#d8dce4', stand: true },
  champion: { sky1: '#5a72b0', sky2: '#c8b0d8', hill: '#8f9ac8', ground: '#6f9a5e', road: '#5a5f6e', edge: '#8a90a0', dash: '#f0e0a0', stand: true },
  route: { sky1: '#7fc8e4', sky2: '#cfeaf2', hill: '#8cc49a', ground: '#77ab5e', road: '#8a8f74', edge: '#9aa080', dash: null, stand: false },
  town: { sky1: '#7fc8e4', sky2: '#d8eef4', hill: '#8cc49a', ground: '#77ab5e', road: '#8a8f74', edge: '#9aa080', dash: null, stand: false },
  offroad: { sky1: '#e8c88e', sky2: '#f4e0b8', hill: '#c9a86c', ground: '#ab8b58', road: '#96784a', edge: '#b0925f', dash: null, stand: false },
};

function battleBg() {
  const kind = B.bg;
  const pal = BG_PAL[kind] || BG_PAL.route;
  const t = G.t;

  // 하늘
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, pal.sky1);
  grad.addColorStop(1, pal.sky2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCREEN_W, 64);

  // 구름
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 90 + t * (4 + i * 2)) % 300) - 30;
    const cy = 10 + i * 9;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(cx, cy, 26, 4);
    ctx.fillRect(cx + 5, cy - 3, 14, 4);
    ctx.fillRect(cx + 16, cy + 2, 12, 3);
  }

  // 관중석 / 능선
  if (pal.stand) {
    ctx.fillStyle = shade(pal.hill, -0.18);
    ctx.fillRect(0, 42, SCREEN_W, 22);
    for (let i = 0; i < 40; i++) {
      const x = (i * 13 + 3) % SCREEN_W;
      const y = 44 + (i % 3) * 5;
      ctx.fillStyle = ['#e8d8c0', '#cdbda6', '#f0e0c8', '#b8a890', '#d8c0b0'][i % 5];
      ctx.fillRect(x, y, 3, 3);
      ctx.fillStyle = ['#e8d8c0', '#cdbda6', '#f0e0c8', '#b8a890', '#d8c0b0'][(i * 3) % 5];
      ctx.fillRect(x + 5, y + 4, 3, 3);
    }
    // 스코어보드
    ctx.fillStyle = '#2a2e38';
    ctx.fillRect(6, 30, 34, 16);
    ctx.fillStyle = '#f0e0a0';
    ctx.fillRect(8, 32, 30, 2);
    ctx.fillStyle = '#e05a4a';
    ctx.fillRect(10, 36, 12, 5);
    ctx.fillStyle = '#8ae6ff';
    ctx.fillRect(26, 36, 10, 5);
  } else if (kind === 'offroad') {
    ctx.fillStyle = shade(pal.hill, -0.1);
    ctx.beginPath();
    ctx.moveTo(0, 64); ctx.lineTo(40, 40); ctx.lineTo(84, 62); ctx.lineTo(140, 38);
    ctx.lineTo(196, 62); ctx.lineTo(240, 44); ctx.lineTo(240, 64); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 10; i++) {
      const x = (i * 26 + 6) % SCREEN_W;
      ctx.fillStyle = '#8a7a62';
      ctx.fillRect(x, 52 + (i % 3) * 4, 6, 8);
      ctx.fillStyle = '#a2907a';
      ctx.fillRect(x + 1, 53 + (i % 3) * 4, 4, 5);
    }
  } else {
    ctx.fillStyle = pal.hill;
    ctx.fillRect(0, 46, SCREEN_W, 18);
    ctx.fillStyle = shade(pal.hill, -0.12);
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.lineTo(30, 46); ctx.lineTo(58, 60); ctx.lineTo(92, 42); ctx.lineTo(128, 60);
    ctx.lineTo(168, 44); ctx.lineTo(204, 60); ctx.lineTo(240, 48); ctx.lineTo(240, 64);
    ctx.lineTo(0, 64); ctx.fill();
    for (let i = 0; i < 9; i++) {
      const x = (i * 29 + 8) % SCREEN_W;
      ctx.fillStyle = '#2f5b2c';
      ctx.fillRect(x, 40 + (i % 3) * 4, 6, 9);
      ctx.fillStyle = '#3a6b34';
      ctx.fillRect(x + 1, 41 + (i % 3) * 4, 4, 6);
    }
  }

  // 땅
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, 62, SCREEN_W, SCREEN_H - 62);
  ctx.fillStyle = shade(pal.ground, -0.12);
  ctx.fillRect(0, 62, SCREEN_W, 2);

  // 트랙 / 도로
  ctx.fillStyle = pal.road;
  ctx.fillRect(0, 84, SCREEN_W, 26);
  ctx.fillStyle = pal.edge;
  ctx.fillRect(0, 84, SCREEN_W, 2);
  ctx.fillStyle = shade(pal.road, -0.22);
  ctx.fillRect(0, 108, SCREEN_W, 2);
  if (pal.dash) {
    for (let x = 0; x < SCREEN_W; x += 18) {
      ctx.fillStyle = pal.dash;
      ctx.fillRect(x, 96, 9, 2);
    }
  }
  // 원근 잔디 결
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = shade(pal.ground, -0.08);
    ctx.fillRect((i * 31) % SCREEN_W, 66 + (i * 17) % 18, 3, 1);
  }
}

function battleShakeOffset() {
  if (!B.shake) return { x: 0, y: 0 };
  const k = 1 - B.shake.t / B.shake.dur;
  const m = B.shake.mag * k;
  return {
    x: Math.round(Math.sin(B.shake.t * 96) * m),
    y: Math.round(Math.cos(B.shake.t * 71) * m * 0.7),
  };
}

function carOffset(side) {
  let dx = 0, dy = 0;
  if (B.lunge && B.lunge.side === side) {
    const k = Math.sin(Math.PI * Math.min(1, B.lunge.t / B.lunge.dur));
    const d = B.lunge.dist * k;
    if (side === 'p') { dx = d; dy = -d * 0.45; }
    else { dx = -d; dy = d * 0.5; }
  }
  if (B.knock && B.knock.side === side) {
    const k = Math.sin(Math.PI * Math.min(1, B.knock.t / B.knock.dur));
    const d = B.knock.dist * k;
    if (side === 'p') { dx -= d; dy += d * 0.3; }
    else { dx += d; dy -= d * 0.3; }
  }
  if (side === 'p' && B.playerIn > 0) dx -= B.playerIn * 120;
  if (side === 'e' && B.enemyIn > 0) dx += B.enemyIn * 120;
  return { dx, dy };
}

function drawCarSprite(model, x, y, flip, side) {
  const blink = side === 'p' ? B.anim.pBlink : B.anim.eBlink;
  const flash = side === 'p' ? B.anim.pFlash : B.anim.eFlash;
  /* 흰색 점멸 → 붉은 점멸 */
  const tint = flash > 0.06 ? '#ffffff' : (flash > 0 ? '#ff8a72' : null);
  const hidden = blink > 0 && Math.floor(blink * 26) % 2 === 0;
  if (hidden) return;
  drawCar(ctx, model, x, y, CAR_PX, flip, tint);
}

function drawBattle() {
  const ea = E(), pa = P();
  if (!ea || !pa) return;
  const sh = battleShakeOffset();

  ctx.save();
  ctx.translate(sh.x, sh.y);
  battleBg();

  /* 전설의 카 — 황금빛 무대 */
  if (B.legend) {
    const t = G.t;
    const gr = ctx.createRadialGradient(188, 46, 6, 188, 46, 96);
    gr.addColorStop(0, 'rgba(255,236,170,0.42)');
    gr.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, SCREEN_W, 110);
    for (let i = 0; i < 16; i++) {
      const a = t * 0.9 + i * 0.39;
      const x = 188 + Math.cos(a) * (30 + (i % 4) * 14);
      const y = 46 + Math.sin(a * 1.3) * (14 + (i % 3) * 8);
      ctx.fillStyle = `rgba(255,246,200,${0.25 + 0.5 * Math.abs(Math.sin(t * 3 + i))})`;
      ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
    }
  }

  const bobE = Math.sin(G.t * 2.4) * 1.2;
  const bobP = Math.sin(G.t * 2.4 + 1) * 1.2;

  /* 무대(플랫폼) */
  ctx.fillStyle = 'rgba(30,34,28,0.35)';
  ctx.beginPath(); ctx.ellipse(188, 69, 48, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(56, 107, 50, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(120,124,132,0.30)';
  ctx.beginPath(); ctx.ellipse(188, 68, 44, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(56, 106, 46, 7, 0, 0, Math.PI * 2); ctx.fill();

  /* 그림자 */
  ctx.fillStyle = 'rgba(24,40,26,0.26)';
  ctx.beginPath(); ctx.ellipse(188, 68, 40, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(56, 105, 42, 6, 0, 0, Math.PI * 2); ctx.fill();

  /* 적 차량 */
  const eo = carOffset('e');
  const eMode = B.thr && B.thr.mode === 'caught' && Math.floor(B.thr.t * 12) % 2 === 0;
  if (!eMode) {
    drawCarSprite(mOf(ea), 128 + eo.dx, 8 + bobE + eo.dy, true, 'e');
  }

  /* 아군 차량 */
  const po = carOffset('p');
  drawCarSprite(mOf(pa), 6 + po.dx, 44 + bobP + po.dy, false, 'p');

  /* 배기 연기 · 머플러 불꽃 */
  if (Math.random() < 0.22) {
    pushParticle({ kind: 'puff', x: 190 + rnd(-4, 4), y: 62 + rnd(-2, 2), vx: rnd(4, 14), vy: rnd(-14, -4), t: 0, dur: 0.7, size: 2, color: '#cfd3da', grav: -6 });
  }
  if (Math.random() < 0.18) {
    pushParticle({ kind: 'puff', x: 12 + rnd(-3, 3), y: 98 + rnd(-2, 2), vx: rnd(-14, -4), vy: rnd(-14, -4), t: 0, dur: 0.7, size: 2, color: '#cfd3da', grav: -6 });
  }
  if (Math.random() < 0.16) {
    pushParticle({ kind: 'flame', x: 193 + rnd(-2, 2), y: 63, vx: rnd(6, 16), vy: rnd(-6, 2), t: 0, dur: 0.22, size: 2, color: '#ff9a3c', grav: -10 });
  }
  if (Math.random() < 0.14) {
    pushParticle({ kind: 'flame', x: 8 + rnd(-2, 2), y: 99, vx: rnd(-16, -6), vy: rnd(-6, 2), t: 0, dur: 0.22, size: 2, color: '#ff9a3c', grav: -10 });
  }
  if (Math.random() < 0.05) {
    pushParticle({ kind: 'flame', x: 194, y: 63, vx: rnd(10, 24), vy: rnd(-4, 4), t: 0, dur: 0.16, size: 3, color: '#ffe27a', grav: 0 });
    pushParticle({ kind: 'spark', x: 194, y: 63, vx: rnd(8, 26), vy: rnd(-20, -2), t: 0, dur: 0.3, size: 2, color: '#ffd36a', grav: 30 });
  }
  if (Math.random() < 0.05) {
    pushParticle({ kind: 'flame', x: 6, y: 99, vx: rnd(-24, -10), vy: rnd(-4, 4), t: 0, dur: 0.16, size: 3, color: '#ffe27a', grav: 0 });
    pushParticle({ kind: 'spark', x: 6, y: 99, vx: rnd(-26, -8), vy: rnd(-20, -2), t: 0, dur: 0.3, size: 2, color: '#ffd36a', grav: 30 });
  }

  /* 전조등 바닥 광원 */
  ctx.fillStyle = 'rgba(255,242,190,0.16)';
  ctx.beginPath(); ctx.ellipse(120, 64, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(64, 101, 16, 4, 0, 0, Math.PI * 2); ctx.fill();

  /* 파티클 */
  for (const p of B.fx) {
    const k = p.t / p.dur;
    const a = 1 - k;
    if (p.kind === 'puff') {
      const r = p.size * (1 + k * 2.2);
      ctx.fillStyle = `rgba(${hexToRgb(p.color).join(',')},${a * 0.55})`;
      ctx.fillRect(Math.round(p.x - r), Math.round(p.y - r), Math.round(r * 2), Math.round(r * 2));
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
      ctx.fillStyle = `rgba(${hexToRgb(p.color).join(',')},${a * 0.8})`;
      ctx.fillRect(Math.round(p.x - p.vx * 0.02), Math.round(p.y - p.vy * 0.02), 3, 2);
    } else if (p.kind === 'flame') {
      const s = p.size * (1 + k);
      ctx.fillStyle = k < 0.4 ? `rgba(255,230,120,${a})` : `rgba(255,110,40,${a * 0.9})`;
      ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), Math.round(s), Math.round(s));
    } else if (p.kind === 'chunk') {
      ctx.fillStyle = `rgba(${hexToRgb(p.color).join(',')},${a})`;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size + 1, p.size);
    } else if (p.kind === 'bolt') {
      ctx.strokeStyle = `rgba(150,235,255,${a})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      let px = p.x, py = p.y;
      ctx.moveTo(px, py);
      for (let i = 0; i < 5; i++) {
        px += rnd(-5, 5); py += rnd(-5, 5);
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (p.kind === 'ring') {
      const r = p.size * easeOut(k);
      ctx.strokeStyle = `rgba(255,255,255,${a * 0.9})`;
      ctx.lineWidth = Math.max(1, 3 * (1 - k));
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
    } else if (p.kind === 'slash') {
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.lineWidth = 2;
      const r = p.size * (0.6 + k * 0.8);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, -0.9 + (p.rot || 0), 0.9 + (p.rot || 0));
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,240,180,${a * 0.7})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.7, -0.7 + (p.rot || 0), 1.1 + (p.rot || 0));
      ctx.stroke();
    } else if (p.kind === 'star') {
      ctx.fillStyle = `rgba(255,240,160,${a})`;
      const s = p.size + 2;
      ctx.fillRect(Math.round(p.x), Math.round(p.y - s), 1, s * 2);
      ctx.fillRect(Math.round(p.x - s), Math.round(p.y), s * 2, 1);
    }
  }

  /* 차키 투척 */
  if (B.thr) {
    const k = B.thr;
    if (k.mode === 'fly') {
      const u = Math.min(1, k.t / k.dur);
      const x = lerp(60, 180, u);
      const y = lerp(92, 44, u) - Math.sin(u * Math.PI) * 34;
      ctx.fillStyle = 'rgba(20,20,26,0.3)';
      ctx.fillRect(Math.round(x) - 1, Math.round(y) + 2, 8, 4);
      ctx.fillStyle = '#f0c94a';
      ctx.fillRect(Math.round(x), Math.round(y), 7, 4);
      ctx.fillRect(Math.round(x) + 6, Math.round(y) - 3, 2, 4);
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(Math.round(x) + 1, Math.round(y), 2, 1);
    } else if (k.mode === 'shake') {
      const w = Math.sin(k.t * 42) * 3;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? '#ffe9a8' : '#ffffff';
        ctx.fillRect(176 + w + i * 5, 46 - i * 4, 2, 2);
      }
    }
  }

  /* 데미지 팝업 */
  for (const p of B.popups) {
    const a = p.t < p.dur * 0.65 ? 1 : 1 - (p.t - p.dur * 0.65) / (p.dur * 0.35);
    const y = p.y - easeOut(Math.min(1, p.t / p.dur)) * 20;
    ctx.globalAlpha = clamp(a, 0, 1);
    setFont(p.size, true);
    ctx.textAlign = 'center';
    const w = ctx.measureText(p.text).width + 6;
    const isBig = p.size >= 13;
    ctx.fillStyle = isBig ? 'rgba(14,10,20,0.55)' : 'rgba(14,10,20,0.35)';
    ctx.fillRect(Math.round(p.x - w / 2), Math.round(y - 2), Math.round(w), p.size + 3);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, Math.round(p.x), Math.round(y));
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  /* 정보창 (흔들림 밖) */
  drawEnemyBox(4, 2, ea);
  drawPlayerBox(124, 64, pa);

  /* 타격 순간 흰 섬광 */
  if (B.anim.eFlash > 0 || B.anim.pFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${0.22 * Math.max(B.anim.eFlash, B.anim.pFlash) / 0.12})`;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
  }

  drawBattlePanel();
}

function hpBar(x, y, w, h, ratio, trail, col, pulse) {
  ctx.fillStyle = '#3b3746';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#cfc9b6';
  ctx.fillRect(x, y, w, h);
  const r = clamp(ratio, 0, 1);
  const tr = clamp(trail, 0, 1);
  // 잔상(방금 깎인 만큼 붉게)
  if (tr > r) {
    const rx = Math.round(w * r);
    const rw = Math.round(w * Math.min(1, tr)) - rx;
    if (rw > 0) {
      ctx.fillStyle = '#e05a4a';
      ctx.fillRect(x + rx, y, rw, h);
      ctx.fillStyle = 'rgba(255,220,210,0.5)';
      ctx.fillRect(x + rx, y, rw, 1);
    }
  }
  ctx.fillStyle = col || (r > 0.5 ? '#4fa84a' : r > 0.22 ? '#d8a63a' : '#c8433a');
  ctx.fillRect(x, y, Math.round(w * r), h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, Math.round(w * r), 1);
  if (pulse > 0 && Math.floor(pulse * 16) % 2 === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x, y, Math.round(w * r), h);
  }
}

function drawEnemyBox(x, y, car) {
  const m = mOf(car);
  panel(x, y, 112, 32);
  ctx.fillStyle = TYPES[m.type].color;
  ctx.fillRect(x + 4, y + 4, 3, 24);
  const g = gradeOf(m);
  const gw = gradeBadge(g, x + 12, y + 4, 7);
  fitTxt(m.name, x + 12 + gw + 2, y + 4, 40, C.ink, 10, 'left');
  txt('Lv.' + car.lv, x + 104, y + 4, '#7a5f2a', 'right', 9);
  txt('HP', x + 12, y + 19, '#57506a', 'left', 8);
  const st = statsOf(car);
  hpBar(x + 28, y + 21, 62, 5, B.shown.e / st.max, B.trail.e / st.max, null, B.hpPulse.e);
}

function drawPlayerBox(x, y, car) {
  const m = mOf(car);
  panel(x, y, 112, 38);
  ctx.fillStyle = TYPES[m.type].color;
  ctx.fillRect(x + 4, y + 4, 3, 30);
  const g = gradeOf(m);
  const gw = gradeBadge(g, x + 12, y + 4, 7);
  fitTxt(m.name, x + 12 + gw + 2, y + 4, 52, C.ink, 10, 'left');
  txt('Lv.' + car.lv, x + 104, y + 4, '#7a5f2a', 'right', 9);
  const st = statsOf(car);
  txt('HP', x + 12, y + 19, '#57506a', 'left', 8);
  hpBar(x + 28, y + 21, 46, 5, B.shown.p / st.max, B.trail.p / st.max, null, B.hpPulse.p);
  txt(`${Math.max(0, Math.round(B.shown.p))}/${car.hpMax}`, x + 104, y + 18, C.ink, 'right', 8);
  txt('EXP', x + 12, y + 29, '#8d86a0', 'left', 7);
  ctx.fillStyle = '#a8a2b4';
  ctx.fillRect(x + 30, y + 31, 56, 2);
  ctx.fillStyle = '#6ab0e0';
  ctx.fillRect(x + 30, y + 31, Math.round(56 * clamp((car.exp || 0) / expNeed(car.lv, g), 0, 1)), 2);
}

function drawBattlePanel() {
  const y = 104, h = 52;

  /* 대기·메시지 중에도 직전 대사를 유지 */
  if (!B.cmd || B.cmd.t !== 'ask') {
    panel(4, y, 232, h);
    if (B.msg && B.msg.length) {
      if (B.msgName) {
        panel(8, y - 14, Math.max(44, measure(B.msgName, 10) + 16), 16, { fill: '#fdfaf0' });
        ctx.fillStyle = '#c8433a';
        ctx.fillRect(10, y - 12, 2, 12);
        txt(B.msgName, 17, y - 11, '#6d3a8a', 'left', 10);
      }
      const lines = B.msg.slice(0, 3);
      const hasP = !!B.msgPortrait;
      if (hasP) {
        panel(8, y + 6, 38, 38, { fill: '#f7f2e2', line: '#3b3746' });
        drawPortrait(B.msgPortrait, B.msgExpr || 'normal', 11, y + 9, 1);
      }
      const txc = hasP ? 50 : 12;
      const top = y + Math.max(5, Math.round((h - lines.length * 14) / 2) + 1);
      lines.forEach((ln, i) => txt(ln, txc, top + i * 14, C.ink, 'left', 11));
      if (B.cmd && B.cmd.t === 'msg' && Math.sin(G.t * 7) > 0) {
        ctx.fillStyle = '#c8433a';
        ctx.fillRect(222, y + h - 10, 5, 1);
        ctx.fillRect(223, y + h - 9, 3, 1);
        ctx.fillRect(224, y + h - 8, 1, 1);
      }
    }
    return;
  }

  const kind = B.cmd.kind;
  panel(4, y, 232, h);

  if (kind === 'action') {
    txt('무엇을 할까?', 12, y + 4, C.ink, 'left', 9);
    const opts = ['공격', '차키', '교체', '도망'];
    for (let i = 0; i < 4; i++) {
      const cx = 18 + (i % 2) * 108;
      const cy = y + 19 + Math.floor(i / 2) * 15;
      const sel = B.cursor === i;
      if (sel) {
        ctx.fillStyle = '#e8e0c8';
        ctx.fillRect(cx - 8, cy - 3, 102, 14);
        ctx.fillStyle = '#c8433a';
        ctx.fillRect(cx - 8, cy - 3, 2, 14);
        txt('▶', cx - 6, cy, '#c8433a', 'left', 8);
      }
      txt(opts[i], cx + 6, cy, sel ? '#20202a' : '#575062');
    }
    return;
  }

  if (kind === 'move') {
    const car = P();
    const moves = mOf(car).moves;
    for (let i = 0; i < 4; i++) {
      const mv = MOVES[moves[i]];
      const cy = y + 4 + i * 11;
      const sel = B.cursor === i;
      if (sel) { ctx.fillStyle = '#e8e0c8'; ctx.fillRect(8, cy - 2, 224, 11); }
      ctx.fillStyle = TYPES[mv.t].color;
      ctx.fillRect(12, cy + 1, 7, 6);
      txt(mv.n, 24, cy - 1, sel ? '#20202a' : '#575062', 'left', 9);
      const tm = typeMult(mv.t, mOf(E()).type);
      if (tm > 1) txt('▲', 200, cy - 1, '#c8433a', 'right', 8);
      else if (tm < 1) txt('▼', 200, cy - 1, '#7a8a96', 'right', 8);
      txt(mv.p ? String(mv.p) : '보조', 226, cy - 1, '#8d86a0', 'right', 8);
    }
    return;
  }

  if (kind === 'key') {
    const ks = keyChoices();
    if (!ks.length) {
      txt('차키가 하나도 없다!', 14, y + 10, C.ink, 'left', 10);
      txt('상점에서 사 두자.', 14, y + 24, '#8d86a0', 'left', 9);
      return;
    }
    ks.forEach((k, i) => {
      const cy = y + 5 + i * 13;
      const sel = B.cursor === i;
      if (sel) { ctx.fillStyle = '#e8e0c8'; ctx.fillRect(8, cy - 2, 224, 13); }
      txt(KEY_INFO[k.id].n, 16, cy - 1, sel ? '#20202a' : '#575062', 'left', 10);
      txt('×' + k.n, 226, cy - 1, '#8d86a0', 'right', 8);
      if (sel) txt(`포획률 ${Math.round(catchChance(k.id) * 100)}%`, 176, cy - 1, '#3f7a3a', 'right', 9);
    });
    return;
  }

  if (kind === 'party' || kind === 'forceParty') {
    G.party.forEach((c, i) => {
      const cy = y + 3 + i * 8;
      if (cy > y + h - 8) return;
      const sel = B.cursor === i;
      if (sel) { ctx.fillStyle = '#e8e0c8'; ctx.fillRect(8, cy - 1, 224, 9); }
      const dead = c.hp <= 0;
      fitTxt(mOf(c).name, 14, cy - 1, 92, dead ? '#a89a90' : (sel ? '#20202a' : '#575062'), 9, 'left');
      txt('Lv.' + c.lv, 160, cy - 1, '#8d86a0', 'right', 8);
      txt(`${Math.max(0, c.hp)}/${c.hpMax}`, 226, cy - 1, dead ? '#c8433a' : '#3f7a3a', 'right', 8);
      if (i === B.pIdx) txt('●', 108, cy - 1, '#c8433a', 'left', 8);
    });
    return;
  }

  if (kind === 'item') {
    const its = itemChoices();
    if (!its.length) { txt('사용할 아이템이 없다!', 14, y + 10, C.ink, 'left', 10); return; }
    its.forEach((it, i) => {
      const cy = y + 5 + i * 13;
      const sel = B.cursor === i;
      if (sel) { ctx.fillStyle = '#e8e0c8'; ctx.fillRect(8, cy - 2, 224, 13); }
      txt(it.id === 'booster' ? '부스터  (+30)' : '풀튠 키트  (전체)', 16, cy - 1, sel ? '#20202a' : '#575062', 'left', 10);
      txt('×' + G.bag.items[it.id], 226, cy - 1, '#8d86a0', 'right', 8);
    });
    return;
  }
}
