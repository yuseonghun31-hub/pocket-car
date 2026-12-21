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
    else if (act === 'right' && B.cursor % 2 === 0 && B.cursor < 4) { B.cursor++; Snd.play('cursor'); }
    else if (act === 'up' && B.cursor >= 2) { B.cursor -= 2; Snd.play('cursor'); }
    else if (act === 'down' && B.cursor + 2 <= 4) { B.cursor += 2; Snd.play('cursor'); }
    else if (act === 'a') {
      Snd.play('select');
      const map = ['fight', 'key', 'item', 'swap', 'run'];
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
  if (kind === 'action') return 5;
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
  yield msg(`${nm(defender)}에게 ${dmg} 데미지!`, null, 760);

  if (mv.drain && dmg > 0) {
    const heal = Math.floor(dmg * mv.drain);
    attacker.hp = Math.min(statsOf(attacker).max, attacker.hp + heal);
    yield msg(`${nm(attacker)}이 ${heal}만큼 회수했다!`, null, 760);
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
  yield wait(B.isWild ? 130 : 220);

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
  yield msg(`가자, ${nm(P())}!`, null, B.isWild ? 360 : 700);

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
      } else if (act === 'item' || act === 'bag') {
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
  if (B.legend) { yield msg('전설의 시험에서는 아이템을 쓸 수 없다!', null, 900); return false; }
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
      yield msg(`${BADGE_NAMES[B.trainer.badge] || '트로피'}를 받았다!`, null, 1000);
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
/* ---------------- 배틀 배경 ----------------
   소실점이 있는 노면 위에 두 대가 마주 보는 구도.
   하늘 → 원경(관중석/능선/메사) → 노면 → 앞쪽 잔디 순으로 깊이를 만든다.
*/
const BG_PAL = {
  circuit: {
    sky1: '#6fbedb', sky2: '#cfe9ef', sun: '#fff6cf', far: '#9cc6bd', farD: '#7ba9a2',
    grass: '#78ab5e', grass2: '#649650', road: '#5f6472', roadD: '#4f5460', roadFar: '#7b8090',
    line: '#e9e4d6', kerb: '#c0392b', stand: true,
  },
  champion: {
    sky1: '#2f3a78', sky2: '#f2ac70', sun: '#ffe1a8', far: '#7a6698', farD: '#5a4a7c',
    grass: '#5f8a52', grass2: '#4b7243', road: '#4a4f5d', roadD: '#3c414d', roadFar: '#5e6473',
    line: '#f2e6b8', kerb: '#c0392b', stand: true, dusk: true,
  },
  route: {
    sky1: '#79c8e4', sky2: '#d8eff6', sun: '#fff8d0', far: '#8fc09a', farD: '#6fa47c',
    grass: '#77ab5e', grass2: '#639752', road: '#6c7180', roadD: '#5b606e', roadFar: '#8a8f9c',
    line: '#e9e2c8', kerb: null, stand: false,
  },
  town: {
    sky1: '#79c8e4', sky2: '#dceff6', sun: '#fff8d0', far: '#9cc0a0', farD: '#7ba07e',
    grass: '#77ab5e', grass2: '#639752', road: '#6c7180', roadD: '#5b606e', roadFar: '#8a8f9c',
    line: '#e9e2c8', kerb: null, stand: false,
  },
  offroad: {
    sky1: '#e2bc80', sky2: '#f6e6c2', sun: '#fff2cc', far: '#c8a468', farD: '#a8864f',
    grass: '#b69661', grass2: '#a4854f', road: '#8a6d3f', roadD: '#785c33', roadFar: '#a2854f',
    line: null, kerb: null, stand: false, dirt: true,
  },
};

const BG_HORIZON = 56;
const BG_CX = 120;

/* 노면 원근: y에 따른 좌우 반폭 */
function roadHalf(y) {
  const k = clamp((y - BG_HORIZON) / (SCREEN_H - BG_HORIZON), 0, 1);
  return 42 + 176 * Math.pow(k, 1.55);
}

function quad(x1, y1, x2, y2, x3, y3, x4, y4, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function bgSky(pal) {
  const g = ctx.createLinearGradient(0, 0, 0, BG_HORIZON + 8);
  g.addColorStop(0, pal.sky1);
  g.addColorStop(0.72, pal.sky2);
  g.addColorStop(1, shade(pal.sky2, 0.18));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCREEN_W, BG_HORIZON + 8);

  const t = G.t;
  /* 해 */
  const sx = pal.dusk ? 176 : 62, sy = pal.dusk ? 40 : 20;
  const rr = pal.dusk ? 20 : 13;
  const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, rr * 2.6);
  glow.addColorStop(0, 'rgba(255,246,200,0.55)');
  glow.addColorStop(1, 'rgba(255,246,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - rr * 3, sy - rr * 3, rr * 6, rr * 6);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sx, sy, rr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = shade(pal.sun, 0.35);
  ctx.beginPath(); ctx.arc(sx - rr * 0.25, sy - rr * 0.25, rr * 0.62, 0, Math.PI * 2); ctx.fill();

  /* 구름 — 두 층이 서로 다른 속도로 흐른다 */
  const cloud = (cx, cy, s, a) => {
    ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
    ctx.fillRect(cx, cy + 3 * s, 22 * s, 4 * s);
    ctx.fillRect(cx + 4 * s, cy + 1 * s, 13 * s, 4 * s);
    ctx.fillRect(cx + 9 * s, cy, 7 * s, 3 * s);
    ctx.fillRect(cx + 16 * s, cy + 2 * s, 9 * s, 3 * s);
    ctx.fillStyle = 'rgba(230,244,252,' + (a * 0.7) + ')';
    ctx.fillRect(cx + 2 * s, cy + 6 * s, 20 * s, 2 * s);
  };
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 96 + t * (3 + i)) % 320) - 60;
    cloud(cx, 8 + i * 9, 1, 0.45 + i * 0.08);
  }
  for (let i = 0; i < 2; i++) {
    const cx = ((i * 150 + t * 7) % 340) - 80;
    cloud(cx, 30 + i * 6, 1.5, 0.28);
  }
}

function bgStands(pal) {
  const t = G.t;
  /* 관중석 구조 */
  ctx.fillStyle = shade(pal.farD, -0.18);
  ctx.fillRect(0, 26, SCREEN_W, 28);
  ctx.fillStyle = pal.farD;
  ctx.fillRect(0, 28, SCREEN_W, 24);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#c9ccd6' : '#dde0e8';
    ctx.fillRect(0, 30 + i * 4, SCREEN_W, 2);
  }
  /* 관중 — 물결처럼 흔들린다 */
  for (let i = 0; i < 84; i++) {
    const x = (i * 23 + 5) % SCREEN_W;
    const row = i % 5;
    const bob = Math.sin(t * 3 + i * 0.9) > 0.55 ? 1 : 0;
    const y = 29 + row * 4 + bob;
    ctx.fillStyle = ['#e8dcC8', '#cdbfa8', '#f0e2cc', '#b9ab94', '#d8c4b4'][i % 5];
    ctx.fillRect(x, y, 2, 3);
    ctx.fillStyle = ['#e0503a', '#4a7fd0', '#e8c04a', '#5fbf7a', '#b06fd0'][i % 5];
    ctx.fillRect(x, y + 3, 2, 1);
  }
  /* 지붕 · 조명 타워 */
  ctx.fillStyle = '#4c5464';
  ctx.fillRect(0, 22, SCREEN_W, 5);
  ctx.fillStyle = '#6a7486';
  ctx.fillRect(0, 22, SCREEN_W, 2);
  [26, 118, 212].forEach((x, i) => {
    ctx.fillStyle = '#3c4250';
    ctx.fillRect(x, 4, 3, 20);
    ctx.fillStyle = '#2a2f3a';
    ctx.fillRect(x - 5, 1, 13, 5);
    const fl = 0.5 + 0.12 * Math.sin(t * 4 + i);
    const gr = ctx.createRadialGradient(x + 1, 3, 1, x + 1, 3, 26);
    gr.addColorStop(0, 'rgba(255,250,210,' + fl + ')');
    gr.addColorStop(1, 'rgba(255,250,210,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(x - 25, -22, 52, 50);
    ctx.fillStyle = '#fff7cc';
    ctx.fillRect(x - 3, 2, 9, 2);
  });
  /* 원경 간판 (적 차량과 겹치지 않게 왼쪽에) */
  ctx.fillStyle = '#22262f';
  ctx.fillRect(66, 26, 30, 12);
  ctx.fillStyle = '#f0e0a0';
  ctx.fillRect(68, 28, 26, 1);
  ctx.fillStyle = '#e05a4a'; ctx.fillRect(69, 31, 9, 5);
  ctx.fillStyle = '#8ae6ff'; ctx.fillRect(82, 31, 8, 5);
}

function bgHills(pal) {
  ctx.fillStyle = pal.far;
  ctx.beginPath();
  ctx.moveTo(0, BG_HORIZON + 2);
  ctx.lineTo(28, 44); ctx.lineTo(58, 54); ctx.lineTo(96, 40); ctx.lineTo(136, 54);
  ctx.lineTo(176, 42); ctx.lineTo(208, 53); ctx.lineTo(240, 46);
  ctx.lineTo(240, BG_HORIZON + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(pal.farD, -0.06);
  ctx.beginPath();
  ctx.moveTo(0, BG_HORIZON + 2);
  ctx.lineTo(40, 50); ctx.lineTo(84, 56); ctx.lineTo(140, 48); ctx.lineTo(200, 56); ctx.lineTo(240, 50);
  ctx.lineTo(240, BG_HORIZON + 2);
  ctx.closePath(); ctx.fill();
  /* 나무 줄기 · 수관 실루엣 */
  for (let i = 0; i < 9; i++) {
    const x = (i * 27 + 8) % 236;
    const y = 44 + (i % 3) * 4;
    ctx.fillStyle = '#4d7a46';
    ctx.fillRect(x + 2, y, 2, 8);
    ctx.fillStyle = '#5f9254';
    ctx.fillRect(x, y - 6, 6, 7);
    ctx.fillStyle = '#6fa861';
    ctx.fillRect(x + 1, y - 7, 4, 3);
  }
}

function bgMesas(pal) {
  ctx.fillStyle = pal.far;
  ctx.beginPath();
  ctx.moveTo(0, BG_HORIZON + 2);
  ctx.lineTo(24, 34); ctx.lineTo(52, 34); ctx.lineTo(64, 50);
  ctx.lineTo(96, 42); ctx.lineTo(120, BG_HORIZON + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(pal.farD, -0.1);
  ctx.beginPath();
  ctx.moveTo(140, BG_HORIZON + 2);
  ctx.lineTo(168, 38); ctx.lineTo(196, 38); ctx.lineTo(214, BG_HORIZON + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(pal.far, 0.16);
  ctx.fillRect(28, 36, 20, 2); ctx.fillRect(172, 40, 20, 2);
  /* 바위 · 선인장 */
  for (let i = 0; i < 7; i++) {
    const x = (i * 34 + 12) % 236;
    const y = 46 + (i % 3) * 3;
    if (i % 3 === 0) {
      ctx.fillStyle = '#2f6b3a'; ctx.fillRect(x, y - 6, 3, 11);
      ctx.fillRect(x - 2, y - 3, 2, 4); ctx.fillRect(x + 3, y - 5, 2, 4);
    } else {
      ctx.fillStyle = '#8c7a5c'; ctx.fillRect(x, y, 6, 5);
      ctx.fillStyle = '#a89674'; ctx.fillRect(x + 1, y, 4, 2);
    }
  }
}

function bgTrack(pal, kind) {
  /* 잔디(지면) */
  ctx.fillStyle = pal.grass;
  ctx.fillRect(0, BG_HORIZON, SCREEN_W, SCREEN_H - BG_HORIZON);
  /* 앞쪽으로 갈수록 살짝 어둡게 — 깊이감 */
  const gr = ctx.createLinearGradient(0, BG_HORIZON, 0, SCREEN_H);
  gr.addColorStop(0, 'rgba(255,255,255,0.10)');
  gr.addColorStop(0.45, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, BG_HORIZON, SCREEN_W, SCREEN_H - BG_HORIZON);

  const hy = BG_HORIZON + 2;
  const yb = SCREEN_H;
  const hF = roadHalf(hy), hN = roadHalf(yb);

  /* 노면 */
  quad(BG_CX - hF, hy, BG_CX + hF, hy, BG_CX + hN, yb, BG_CX - hN, yb, pal.road);
  /* 원경 노면은 밝게(대기 원근) */
  quad(BG_CX - hF, hy, BG_CX + hF, hy, BG_CX + hF * 1.35, hy + 16, BG_CX - hF * 1.35, hy + 16, pal.roadFar);
  /* 차선 방향으로 파인 자국 */
  for (let i = 0; i < 6; i++) {
    const k0 = i / 6, k1 = (i + 0.55) / 6;
    const y0 = hy + (yb - hy) * k0 * k0, y1 = hy + (yb - hy) * k1 * k1;
    const w0 = roadHalf(y0) * 0.30, w1 = roadHalf(y1) * 0.30;
    quad(BG_CX - w0, y0, BG_CX - w0 + roadHalf(y0) * 0.16, y0, BG_CX - w1 + roadHalf(y1) * 0.16, y1, BG_CX - w1, y1, pal.roadD);
    quad(BG_CX + w0 - roadHalf(y0) * 0.16, y0, BG_CX + w0, y0, BG_CX + w1, y1, BG_CX + w1 - roadHalf(y1) * 0.16, y1, pal.roadD);
  }

  /* 가장자리 선 */
  if (pal.line) {
    const lw = 1.6;
    const edge = (side) => {
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(BG_CX + side * (hF - 2), hy);
      ctx.lineTo(BG_CX + side * (hN - 2), yb);
      ctx.stroke();
    };
    edge(-1); edge(1);
  }
  /* 서킷 연석 — 붉은/흰 블록 */
  if (pal.kerb) {
    for (let i = 0; i < 14; i++) {
      const k0 = i / 14, k1 = (i + 0.5) / 14;
      const y0 = hy + (yb - hy) * k0 * k0, y1 = hy + (yb - hy) * k1 * k1;
      const w0 = roadHalf(y0) - 4, w1 = roadHalf(y1) - 4;
      const col = i % 2 ? '#e9e4d6' : pal.kerb;
      quad(BG_CX - w0 - 4, y0, BG_CX - w0, y0, BG_CX - w1, y1, BG_CX - w1 - 5, y1, col);
      quad(BG_CX + w0, y0, BG_CX + w0 + 4, y0, BG_CX + w1 + 5, y1, BG_CX + w1, y1, col);
    }
  }
  /* 가운데 점선 */
  if (pal.line) {
    for (let i = 0; i < 7; i++) {
      const k0 = (i + 0.15) / 7, k1 = (i + 0.55) / 7;
      const y0 = hy + (yb - hy) * k0 * k0, y1 = hy + (yb - hy) * k1 * k1;
      const w0 = Math.max(1, roadHalf(y0) * 0.035), w1 = Math.max(1, roadHalf(y1) * 0.035);
      quad(BG_CX - w0, y0, BG_CX + w0, y0, BG_CX + w1, y1, BG_CX - w1, y1, pal.line);
    }
  }
  /* 흙길 바퀴 자국 */
  if (kind === 'offroad') {
    for (let i = 0; i < 5; i++) {
      const k0 = i / 5, k1 = (i + 0.6) / 5;
      const y0 = hy + (yb - hy) * k0 * k0, y1 = hy + (yb - hy) * k1 * k1;
      const w0 = roadHalf(y0) * 0.45, w1 = roadHalf(y1) * 0.45;
      quad(BG_CX - w0, y0, BG_CX - w0 + 3, y0, BG_CX - w1 + 5, y1, BG_CX - w1, y1, 'rgba(120,96,58,0.35)');
      quad(BG_CX + w0 - 3, y0, BG_CX + w0, y0, BG_CX + w1, y1, BG_CX + w1 - 5, y1, 'rgba(120,96,58,0.35)');
    }
  }

  /* 가드레일 (서킷 · 챔피언) */
  if (pal.stand) {
    ctx.fillStyle = '#9aa4ae';
    ctx.fillRect(0, hy - 5, SCREEN_W, 3);
    ctx.fillStyle = '#d8dee4';
    ctx.fillRect(0, hy - 5, SCREEN_W, 1);
    ctx.fillStyle = '#6a747e';
    for (let x = 6; x < SCREEN_W; x += 26) ctx.fillRect(x, hy - 5, 2, 7);
  }

  /* 앞쪽 잔디 결 */
  for (let i = 0; i < 16; i++) {
    const x = (i * 37 + 11) % SCREEN_W;
    const y = 120 + (i * 13) % 38;
    ctx.fillStyle = 'rgba(40,70,30,0.14)';
    ctx.fillRect(x, y, 3, 1);
  }

  /* 타이어 월 · 도로 표지 (서킷) */
  if (kind === 'circuit' || kind === 'champion') {
    const tire = (x, y) => {
      ctx.fillStyle = '#1d1e22'; ctx.fillRect(x, y, 9, 8);
      ctx.fillStyle = '#2c2e34'; ctx.fillRect(x + 1, y + 1, 7, 6);
      ctx.fillStyle = '#3a3d44'; ctx.fillRect(x + 3, y + 3, 3, 2);
    };
    tire(6, 46); tire(15, 46); tire(6, 54); tire(24, 50);
    tire(210, 46); tire(219, 46); tire(210, 54); tire(228, 50);
  }
}

function battleBg() {
  const kind = B.bg;
  const pal = BG_PAL[kind] || BG_PAL.route;
  const t = G.t;

  bgSky(pal);
  if (pal.stand) bgStands(pal);
  else if (kind === 'offroad') bgMesas(pal);
  else bgHills(pal);
  bgTrack(pal, kind);

  /* 해질녘 · 챔피언 — 무대 조명 */
  if (pal.dusk) {
    const beam = (x, w, a) => {
      const g = ctx.createLinearGradient(x, 0, x + w, 90);
      g.addColorStop(0, 'rgba(255,244,190,' + a + ')');
      g.addColorStop(1, 'rgba(255,244,190,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + w, 0);
      ctx.lineTo(x + w * 2.4, 96); ctx.lineTo(x + w * 1.1, 96);
      ctx.closePath(); ctx.fill();
    };
    beam(30, 8, 0.16 + 0.05 * Math.sin(t * 1.4));
    beam(150, 7, 0.14 + 0.05 * Math.sin(t * 1.1 + 1));
    /* 색종이 */
    for (let i = 0; i < 12; i++) {
      const x = ((i * 47 + t * 9) % SCREEN_W);
      const y = ((i * 23 + t * 14) % 96);
      ctx.fillStyle = ['#f5d76e', '#e0503a', '#8ae6ff', '#ffffff'][i % 4];
      ctx.globalAlpha = 0.55;
      ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
      ctx.globalAlpha = 1;
    }
  }
  /* 공통 대기 안개 — 원경과 노면 경계를 부드럽게 */
  const haze = ctx.createLinearGradient(0, BG_HORIZON - 12, 0, BG_HORIZON + 20);
  haze.addColorStop(0, 'rgba(255,255,255,0)');
  haze.addColorStop(0.5, 'rgba(255,255,255,0.10)');
  haze.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, BG_HORIZON - 12, SCREEN_W, 32);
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

  /* 바퀴 자국 · 접지 그림자 */
  const skid = (cx, cy, side) => {
    ctx.fillStyle = 'rgba(20,20,24,0.16)';
    ctx.fillRect(cx - 30, cy - 1, 60, 2);
    ctx.fillStyle = 'rgba(20,20,24,0.10)';
    ctx.fillRect(cx - 34, cy + 2, 68, 1);
  };
  skid(188, 63, 'e'); skid(56, 99, 'p');
  const shadow = (cx, cy, w) => {
    const gr = ctx.createRadialGradient(cx, cy, 1, cx, cy, w);
    gr.addColorStop(0, 'rgba(16,22,16,0.42)');
    gr.addColorStop(0.7, 'rgba(16,22,16,0.16)');
    gr.addColorStop(1, 'rgba(16,22,16,0)');
    ctx.fillStyle = gr;
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(1, 0.22);
    ctx.beginPath(); ctx.arc(0, 0, w, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  shadow(188, 64, 44);
  shadow(56, 100, 48);

  /* 차량 뒤 은은한 빛무리 — 배경과 분리 */
  const halo = (cx, cy, r, a) => {
    const g = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,250,' + a + ')');
    g.addColorStop(1, 'rgba(255,255,250,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  };
  halo(188, 42, 62, 0.13);
  halo(56, 80, 62, 0.10);

  /* 적 차량 */
  const eo = carOffset('e');
  const eMode = B.thr && B.thr.mode === 'caught' && Math.floor(B.thr.t * 12) % 2 === 0;
  if (!eMode) {
    drawCarSprite(mOf(ea), 128 + eo.dx, 8 + bobE + eo.dy, true, 'e');
  }

  /* 아군 차량 */
  const po = carOffset('p');
  drawCarSprite(mOf(pa), 6 + po.dx, 44 + bobP + po.dy, false, 'p');

  /* 돌진하는 쪽 뒤로 스피드 라인 */
  if (B.lunge) {
    const k = B.lunge.t / B.lunge.dur;
    const a = Math.sin(Math.PI * k);
    const side = B.lunge.side;
    for (let i = 0; i < 5; i++) {
      const len = 10 + i * 6;
      const yy = (side === 'e' ? 40 : 78) + i * 5;
      const xx = side === 'e' ? 124 - i * 3 : 96 + i * 6;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.20 * a).toFixed(2) + ')';
      ctx.fillRect(side === 'e' ? xx - len : xx, yy, len, 1);
    }
  }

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
  /* 홈 */
  ctx.fillStyle = '#26232f';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#b9b2a0';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#8f8878';
  ctx.fillRect(x, y + h - 1, w, 1);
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
  const base = col || (r > 0.5 ? '#4fa84a' : r > 0.22 ? '#d8a63a' : '#c8433a');
  const fw = Math.round(w * r);
  if (fw > 0) {
    const gr = ctx.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, shade(base, 0.34));
    gr.addColorStop(0.55, base);
    gr.addColorStop(1, shade(base, -0.22));
    ctx.fillStyle = gr;
    ctx.fillRect(x, y, fw, h);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(x, y, fw, 1);
  }
  /* 눈금 */
  ctx.fillStyle = 'rgba(30,26,36,0.35)';
  for (let i = 1; i < 4; i++) ctx.fillRect(x + Math.round(w * i / 4), y, 1, h);
  if (pulse > 0 && Math.floor(pulse * 16) % 2 === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x, y, fw, h);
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
    txt('무엇을 할까?', 12, y + 3, C.ink, 'left', 9);
    const opts = ['공격', '차키', '아이템', '교체', '도망'];
    for (let i = 0; i < 5; i++) {
      const cx = 16 + (i % 2) * 108;
      const cy = y + 16 + Math.floor(i / 2) * 12;
      const sel = B.cursor === i;
      if (sel) {
        ctx.fillStyle = '#e8e0c8';
        ctx.fillRect(cx - 6, cy - 2, 100, 11);
        ctx.fillStyle = '#c8433a';
        ctx.fillRect(cx - 6, cy - 2, 2, 11);
        txt('▶', cx - 4, cy - 1, '#c8433a', 'left', 7);
      }
      txt(opts[i], cx + 7, cy - 1, sel ? '#20202a' : '#575062', 'left', 9);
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
    if (!its.length) { txt('사용할 아이템이 없다!', 14, y + 10, C.ink, 'left', 10); txt('상점에서 사 두자.', 14, y + 24, '#8d86a0', 'left', 9); return; }
    its.forEach((it, i) => {
      const cy = y + 5 + i * 13;
      const sel = B.cursor === i;
      if (sel) { ctx.fillStyle = '#e8e0c8'; ctx.fillRect(8, cy - 2, 224, 13); }
      const info = ITEM_INFO[it.id] || { n: '아이템', d: '' };
      txt(info.n, 16, cy - 1, sel ? '#20202a' : '#575062', 'left', 10);
      txt(info.d, 92, cy, '#8d86a0', 'left', 8);
      txt('×' + G.bag.items[it.id], 226, cy - 1, '#8d86a0', 'right', 8);
    });
    return;
  }
}
