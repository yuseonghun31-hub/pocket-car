/* =========================================================
   POCKET CAR — story.js
   챕터 · 목표 · 이벤트 연출 · 선택지 · 히든 포스트게임
   ========================================================= */

/* ---------------- 목표(퀘스트) ---------------- */
const STAGES = [
  { id: 'rival1', chapter: 1, title: '첫 시동', where: '모터 타운',
    text: '연구소 앞에서 라이벌 준과 첫 승부를 치러라', npc: 'rival1' },
  { id: 'gang1Done', chapter: 2, title: '국도 풀숲의 검은 그림자', where: '국도 풀숲',
    text: '동쪽 길목을 막은 블랙피스톤 조무래기를 쫓아내라', npc: 'gang1' },
  { id: 'badgeRoute', chapter: 2, title: '국도 풀숲의 검은 그림자', where: '국도 풀숲',
    text: '국도 관장 광수에게 도전해 국도 트로피를 얻어라', npc: 'leaderRoute' },
  { id: 'gangSparkDone', chapter: 3, title: '서킷의 스파크', where: '서킷 · 고속도로',
    text: '서킷 입구를 막은 간부 스파크를 쫓아내라', npc: 'gangSpark' },
  { id: 'badgeCircuit', chapter: 3, title: '서킷의 스파크', where: '서킷 · 고속도로',
    text: '서킷 관장 태훈에게 도전해 서킷 트로피를 얻어라', npc: 'leaderCircuit' },
  { id: 'gangDozeDone', chapter: 4, title: '험로의 불도저', where: '험로 · 오프로드',
    text: '험로를 막은 간부 불도저를 막아라', npc: 'gangDoze' },
  { id: 'badgeOffroad', chapter: 4, title: '험로의 불도저', where: '험로 · 오프로드',
    text: '험로 관장 민수에게 도전해 험로 트로피를 얻어라', npc: 'leaderOffroad' },
  { id: 'bossDone', chapter: 5, title: '챔피언 서킷', where: '챔피언 서킷',
    text: '챔피언 서킷에서 두목 피스톤을 막아라', npc: 'bossPiston' },
  { id: 'coastLetter', chapter: 6, title: '해안의 도전장', where: '모터 타운 남쪽', npc: null,
    text: '모터 타운 남쪽 출구로 나가 해안 국도를 지나 선셋 하버로 가라' },
  { id: 'badgeCoast', chapter: 6, title: '해안의 도전장', where: '선셋 하버', npc: 'leaderCoast',
    text: '항구 관장 해랑에게 도전해 해안 트로피를 얻어라' },
  { id: 'rivalSeaDone', chapter: 6, title: '썬셋 로드의 마지막 주행', where: '선셋 하버 부두', npc: 'rivalSea',
    text: '부두에서 기다리는 라이벌 준과 마지막 승부를 치러라' },
  { id: 'champDone', chapter: 7, title: '챔피언 서킷', where: '챔피언 서킷',
    text: '챔피언 차신에게 도전하라', npc: 'champ' },
  { id: 'ending', chapter: 7, title: '포켓카 마스터', where: '전국',
    text: '전당등록을 노려라', npc: null },
];

const LEGEND_ORDER = ['f40', 'mclarenf1', 'chiron'];
const CLUE_KEYS = { f40: 'clueF40', mclarenf1: 'clueMcl', chiron: 'clueChi' };


/* ---------------- CH.8 월드 그랑프리 (해안의 마스터 이후) ---------------- */
const GP_KEYS = ['gpMonaco', 'gpNurburg', 'gpTokyo', 'gpVegas'];
const GP_OPTIONS = [
  { label: '모나코 · 몬테카를로' },
  { label: '독일 · 뉘르부르크링' },
  { label: '일본 · 도쿄 시부야' },
  { label: '미국 · 라스베이거스' },
];
const GP_DESTS = [
  { to: 'monaco', x: 1, y: 12, dir: 'right' },
  { to: 'nurburg', x: 1, y: 13, dir: 'right' },
  { to: 'tokyo', x: 1, y: 12, dir: 'right' },
  { to: 'vegas', x: 1, y: 12, dir: 'right' },
];
const GP_TROPHY_NAMES = { gpMonaco: '모나코', gpNurburg: '뉘르부르크', gpTokyo: '도쿄', gpVegas: '라스베이거스' };
const BADGE_KEYS = ['Route', 'Circuit', 'Offroad', 'Coast'];
const GP_STAGES = [
  { id: 'gpStart', chapter: 8, title: '월드 그랑프리', where: '선셋 하버 부두',
    text: '선셋 하버 부두의 월드 투어 데스크에서 세계 무대에 도전하라' },
  { id: 'gpTour', chapter: 8, title: '월드 그랑프리', where: '모나코 · 뉘르부르크링 · 도쿄 · 라스베이거스',
    text: '그랑프리 챔피언을 꺾고 세계 트로피를 모아라' },
  { id: 'gpFinal', chapter: 9, title: '세계 챔피언', where: '선셋 하버',
    text: '세계 챔피언 슈마허와 마지막 승부를 치러라' },
];

function domesticTrophies() { return BADGE_KEYS.filter(k => G.story['badge' + k]).length; }
function gpTrophies() { return GP_KEYS.filter(k => G.story[k]).length; }
function trophiesCount() { return domesticTrophies() + gpTrophies(); }

function runWorldEnding() {
  saveAll();
  G.mode = 'ENDING';
  UI.end = { phase: 'flash', t: 0, scroll: 0, kind: 'world' };
  BGM.stop();
  Snd.play('victory');
}

function checkGPAll() {
  if (GP_KEYS.every(k => G.story[k]) && !G.story.gpAll) {
    setStory('gpAll');
    toast('그랑프리 트로피 4개 완성! 선셋 하버에 세계 챔피언이 나타났다', 3.2);
  }
}

function legendsCaught() {
  return LEGEND_ORDER.filter(id => G.story['legend_' + id]).length;
}

/* 세 대를 모두 잡으면 히든 NPC·목표가 열린다 (세이브에 함께 기록) */
function syncLegendFlags() {
  const all = legendsCaught() >= 3;
  if (all && !G.story.legendAll) {
    G.story.legendAll = true;
    saveStory();
  }
}

/* ---------------- 전설의 카 히든 에피소드 ----------------
   세 마리 모두 스토리 단계에 맞춰 숨은 에피소드를 끝내야 모습을 드러낸다. */
function legendUnlocked(id) {
  if (id === 'f40') return !!G.story.bossDone && !!G.story.epF40;
  if (id === 'mclarenf1') return !!G.story.badgeCoast && !!G.story.epMclaren;
  if (id === 'chiron') return !!G.story.ending && !!G.story.epChiron;
  return false;
}

const LEGEND_TRIAL = {
  f40: {
    tid: 'trialF40', name: 'F40의 그림자',
    intro: ['…풀숲의 안개가 붉게 물들었다.', '전설을 좇는 자여, 그 이름에 걸맞은 주행인지 보여라.'],
    out: ['…좋다. 붉은 유령이 길을 열었다.', '이제 진짜를 만날 자격이 생겼군.'],
  },
  mclarenf1: {
    tid: 'trialMclaren', name: '피트의 유령',
    intro: ['3번 피트의 불이 하나둘 켜진다.', '20년 전 기록을 깨러 온 자여 — 먼저 나를 넘어라.'],
    out: ['…기록이 갱신됐군. 저 문 너머에서 기다리고 있다.'],
  },
  chiron: {
    tid: 'trialChiron', name: '블랙피스톤 잔당대장',
    intro: ['큭, 이 푸른 차는 우리가 먼저 찾았다!', '두목님의 야망을 위해 — 이 트랙을 열어 줄 수 없다!'],
    out: ['…두목님, 죄송합니다… 잔당은 여기서 물러나겠습니다.'],
  },
};

function runLegendTrial(id) {
  const info = LEGEND_TRIAL[id];
  if (!info) return;
  G.scene = { id: 'legend' };
  BGM.stop();
  Snd.play('encounter');
  flash('#ffe9a8', 0.35);
  speak([{ name: info.name, expr: 'tense', lines: info.intro }], () => {
    sceneBattle(info.tid, (res) => {
      if (res === 'win') {
        setStory('trial_' + id);
        speak([{ name: info.name, lines: info.out }], () => { G.scene = null; runLegend(id); });
      } else if (res === 'lose') {
        speak([{ name: info.name, lines: ['…아직 전설은 너무 멀다. 정비하고 다시 오게.'] }]);
      } else {
        speak([{ name: info.name, lines: ['…전설은 그렇게 쉽게 주어지지 않는다.'] }]);
      }
    });
  });
}

/* 숨은 표식을 다 찾았을 때 전설의 에피소드가 열린다 */
function afterSecretClaim(s) {
  const eps = [
    { key: 'epF40', label: '붉은 타이어 자국', ids: ['skidF40_1', 'skidF40_2', 'skidF40_3'],
      lines: ['세 개의 붉은 타이어 자국이 하나로 이어진다.', '자국 끝, 국도 풀숲 북쪽에서 붉은 차체가 천천히 모습을 드러냈다!'] },
    { key: 'epMclaren', label: '낡은 랩타임 기록', ids: ['pitRec_1', 'pitRec_2', 'pitRec_3'],
      lines: ['세 장의 기록 쪽지가 한 장처럼 겹쳐진다.', '서킷 3번 피트의 문이 무거운 소리를 내며 열렸다. 어둠 속, 오렌지색 차체가!'] },
    { key: 'epChiron', label: '검은 옷의 흔적', ids: ['chiMark_1', 'chiMark_2', 'chiMark_3'],
      lines: ['검은 옷의 흔적이 하나의 장소를 가리킨다.', '험로 바위 그늘 — 블랙피스톤 잔당이 푸른 차 앞에 둘러서 있다!'] },
  ];
  const ep = eps.find(e => e.ids.includes(s.id));
  if (!ep) return;
  const n = ep.ids.filter(x => G.story['secret_' + x]).length;
  if (n < 3) { toast(`${ep.label} ${n}/3`, 2.0); return; }
  if (!G.story[ep.key]) {
    setStory(ep.key);
    speak([{ name: '???', lines: ep.lines }]);
  }
}

function objective() {
  for (const s of STAGES) {
    if (!G.story[s.id]) return s;
  }
  if (!G.story.ending) return null;
  if (!G.story.gpStart) {
    return { id: 'gpStart', chapter: 8, title: '월드 그랑프리', where: '선셋 하버 부두', npc: 'tourDesk',
      text: '선셋 하버 부두의 월드 투어 데스크에서 세계 무대에 도전하라' };
  }
  const gpN = gpTrophies();
  if (gpN < 4) {
    return { id: 'gpTour', chapter: 8, title: '월드 그랑프리', where: '모나코 · 뉘르부르크링 · 도쿄 · 라스베이거스', npc: null,
      text: `그랑프리 챔피언을 꺾고 세계 트로피를 모아라 (${gpN}/4)` };
  }
  if (!G.story.gpFinal) {
    return { id: 'gpFinal', chapter: 9, title: '세계 챔피언', where: '선셋 하버', npc: 'worldChamp',
      text: '선셋 하버에 나타난 세계 챔피언 슈마허와 마지막 승부를 치러라' };
  }
  return null;
}

function chapterTitle() {
  const o = objective();
  return o ? `CH.${o.chapter} ${o.title}` : '에필로그';
}

function setStory(key) {
  if (!key) return;
  if (G.story[key]) return;
  G.story[key] = true;
  saveStory();
  savePart('meta');
  updateHUD();
}

/* ---------------- 보상 지급 ---------------- */
function giveReward(r) {
  if (!r) return '';
  if (r.k === 'key') {
    const n = r.n || 1;
    G.bag.keys[r.id] = (G.bag.keys[r.id] || 0) + n;
    savePart('bag');
    return `${(typeof KEY_INFO !== 'undefined' && KEY_INFO[r.id]) ? KEY_INFO[r.id].n : '차키'} ${n}개`;
  }
  if (r.k === 'item') {
    const n = r.n || 1;
    G.bag.items[r.id] = (G.bag.items[r.id] || 0) + n;
    savePart('bag');
    return `${(ITEM_INFO[r.id] || {}).n || '아이템'} ${n}개`;
  }
  if (r.k === 'credit') {
    G.bag.credits += (r.n || 0);
    savePart('bag');
    return `${r.n} 크레딧`;
  }
  return '';
}

/* ---------------- 대사 큐 ---------------- */
function speak(list, done) {
  let i = 0;
  const step = () => {
    if (i >= list.length) { G.scene = null; if (done) done(); return; }
    const it = list[i++];
    if (it.fn) { it.fn(); step(); return; }
    say(it.lines || [it.text || '...'], { name: it.name, expr: it.expr, portrait: it.portrait, onDone: step });
  };
  step();
}

/* ---------------- 스토리 지점(밟으면 발생) ---------------- */
const STORY_SPOTS = {
  town: { '16,22': 'coastLetter' },
  route1: { '31,13': 'gang1' },
  circuit: { '6,12': 'gangSpark', '10,21': 'rivalCrisis' },
  offroad: { '10,13': 'gangDoze' },
  champion: { '6,12': 'bossPiston' },
};

function storySpotAt(mapId, x, y) {
  const m = STORY_SPOTS[mapId];
  if (!m) return null;
  const id = m[x + ',' + y];
  if (!id) return null;
  if (G.story[SCENE_FLAG[id] || id]) return null;
  return id;
}

/* 장면 → 완료 플래그 (없으면 반복 가능) */
const SCENE_FLAG = {
  intro: null,
  rival1: 'rival1',
  gang1: 'gang1Done',
  leaderRoute: 'badgeRoute',
  rival2: null,
  gangSpark: 'gangSparkDone',
  rivalCrisis: 'rivalCrisisDone',
  leaderCircuit: 'badgeCircuit',
  gangDoze: 'gangDozeDone',
  leaderOffroad: 'badgeOffroad',
  bossPiston: 'bossDone',
  champ: 'champDone',
  legendMaster: 'masterDone',
  ending: 'ending',
  coastLetter: 'coastLetter',
  leaderCoast: 'badgeCoast',
  rivalSea: 'rivalSeaDone',
  tourDesk: null,
  gpMonaco: 'gpMonaco',
  gpNurburg: 'gpNurburg',
  gpTokyo: 'gpTokyo',
  gpVegas: 'gpVegas',
  gpWorld: 'gpFinal',
  hintF40: null,
  hintMclaren: null,
  hintChiron: null,
};

/* ---------------- 장면 정의 ---------------- */
function runScene(id) {
  if (G.dialog) return;
  if (G.scene) return;
  const fn = SCENES[id];
  if (!fn) return;
  const flag = SCENE_FLAG[id];
  if (flag && G.story[flag]) return;
  G.scene = { id };
  fn();
  if (!G.dialog) G.scene = null;
}
function objectiveToast() {
  const o = objective();
  if (o) toast(`목표 · ${o.text}`, 2.6);
}

/* 장면 안에서 쓰는 단발 대사: 끝나면 장면을 반드시 해제한다 */
function sceneSay(lines, name, done, expr) {
  say(lines, { name, expr, onDone: () => { G.scene = null; if (done) done(); } });
}

/* 전투 호출 도우미: 대사 → 배틀 → 결과 대사 */
function sceneBattle(tid, done) {
  const t = TRAINERS[tid];
  if (G.flags['tr_' + tid]) {
    G.scene = null;
    say(t.again || ['…또 붙어 볼래?'], { name: t.name, onDone: () => { if (done) done('again'); } });
    return;
  }
  G.scene = G.scene || { id: tid };
  startTrainerBattle(tid, null, (res) => {
    if (done) done(res);
  });
}

/* ---------------- 전설의 카 조우 ---------------- */
function runLegend(id) {
  const car = CARS_BY_ID[id];
  if (!car || !car.legend) return;
  if (G.story['legend_' + id]) return;
  if (G.dialog || G.scene || (typeof B !== 'undefined' && B.on)) return;
  if (!partyAlive()) {
    say(['지금은 싸울 자동차가 없다.', '정비소에서 파티를 회복하고 다시 오자.'], { name: '차박사' });
    return;
  }
  if (!G.story['trial_' + id]) { runLegendTrial(id); return; }
  G.scene = { id: 'legend' };
  BGM.stop();
  Snd.play('encounter');
  flash('#ffe9a8', 0.45);
  shakeScreen(0.5, 4);
  const clue = G.story[CLUE_KEYS[id]] ? ' — 블랙피스톤이 노리던 ECU가 이 차의 심장에 있다.' : '';
  const lines = ['주변 소리가 뚝 끊겼다. 풀숲이 숨을 죽인다.']
    .concat(car.lore || [])
    .concat([`전설의 ${car.name} — Lv.${car.lv}${clue}`, '지금 말을 걸면 배틀이 시작된다. 차키를 준비했는지 확인하자.']);
  say(lines, {
    name: '???',
    expr: 'tense',
    onDone: () => {
      startLegendBattle(id, (res) => {
        G.scene = null;
        if (res === 'catch') {
          toast(`전설의 ${car.name} 획득! 도감 [전설] 등록`, 3.0);
        } else if (res === 'run') {
          say(['전설의 카는 다시 잠들었다.', '차키를 넉넉히 챙겨 다시 찾아오자.'], { name: '차박사' });
        } else if (res === 'lose') {
          toast('전설의 카는 아직 쓰러지지 않았다.', 2.4);
        } else {
          toast('전설은 쓰러져도 사라지지 않는다. 다시 도전하자.', 2.4);
        }
      });
    },
  });
}

const SCENES = {
  /* ---------- 도입: 차박사의 연구소 ---------- */
  intro() {
    speak([
      { name: '차박사', lines: [
        '자네가 요즘 마을에서 소문난 그 아이로군.',
        '차를 좋아한다고 들었네. 좋아하는 걸로 끝내지 말고, 직접 부려 보게.',
        '이건 내가 아끼는 세 대의 열쇠라네. 하나를 골라 평생의 파트너로 삼게.',
      ] },
      { name: '차박사', expr: 'tense', lines: [
        '…그리고 한 가지 더. 요즘 검은 옷을 입은 자들이 이 도시를 어슬렁거리지.',
        '그들이 노리는 건 차가 아니라, 차의 심장 — ECU 코드라네.',
        '국도 풀숲, 서킷 피트, 험로 바위 그늘. 세 곳에 전설의 카가 잠들어 있지. 그 심장을 지켜 주게.',
      ] },
    ], () => {
      G.mode = 'STARTER';
      UI.starter = { cursor: 1, confirm: false };
      BGM.start('field');
    });
  },

  /* ---------- CH.1 라이벌 등장 ---------- */
  rival1() {
    speak([
      { name: '라이벌 준', lines: [
        '야, 너도 차 받았어? 나도 방금 받았다!',
        '차박사님이 너한테만 좋은 걸 줬다는 소문이 있더라.',
        '말로 하지 말고, 한 번 붙어 보자고!',
      ] },
    ], () => {
      sceneBattle('rival1', (res) => {
        if (res === 'win') {
          G.bag.credits += 500;
          savePart('bag');
          updateHUD();
          setStory('rival1');
          speak([
            { name: '라이벌 준', expr: 'win', lines: [
              '크윽… 내 차가…!',
              '좋아, 인정한다. 첫 승부는 네가 가져가.',
              '이거 받아. 첫 승부 기념비야. 다음엔 안 진다!',
            ] },
            { name: '라이벌 준', expr: 'tense', lines: [
              '근데 요즘 이상해. 검은 옷들이 연구소 근처를 맴돌아.',
              '옛날 차들의 ECU를 뽑아 간다는 소문이 있어. 조심해.',
            ] },
          ], () => {
            toast('보너스 500 크레딧 획득!', 2.4);
            objectiveToast();
          });
        } else if (res === 'lose') {
          setStory('rival1');
          speak([
            { name: '라이벌 준', lines: [
              '하! 봤지? 내가 더 위야.',
              '근데… 너 꽤 끈질기더라. 다음엔 서킷에서 보자.',
              '기운 차리고 국도로 가 봐. 거기서부터 진짜 시작이야.',
            ] },
          ], () => objectiveToast());
        } else {
          setStory('rival1');
          objectiveToast();
        }
      });
    });
  },

  /* ---------- CH.2 조무래기 : 첫 단서 ---------- */
  gang1() {
    speak([
      { name: '블랙피스톤 조무래기', lines: [
        '어이, 꼬마. 이 길은 우리가 쓴다.',
        '두목 명령이다. 옛날 차들의 ECU를 모조리 뽑아 와라!',
        '차키 같은 걸 던지고 다니는 애는 그냥 보내 줄 수 없지!',
      ] },
    ], () => {
      sceneBattle('gang1', (res) => {
        if (res === 'win') {
          setStory('gang1Done');
          setStory('clueF40');
          speak([
            { name: '블랙피스톤 조무래기', lines: [
              '이런… 이건 우리 두목이 알면 난 끝장이야…',
              '이봐, 관장 광수한테 가 봐. 우리 얘기를 하고 있더라고.',
            ] },
            { name: '블랙피스톤 조무래기', expr: 'tense', lines: [
              '…맞다. 주머니에 있던 거, 돌려줘. 그건 찢어진 지시서야.',
              '「F40 ECU — 국도 풀숲 세 번째 굽이」… 두목이 직접 쓴 거야.',
            ] },
            { name: '차박사', expr: 'tense', lines: [
              'ECU 첫 조각이군. F40의 심장에는 40년 전 르망의 연소 지도가 들어 있네.',
              '그 코드 하나만으로도 폭주 머신의 절반이 완성된다네. 부탁하네.',
            ] },
          ], () => {
            toast('단서 획득 · F40 ECU', 3.0);
            objectiveToast();
            Snd.play('chapter');
          });
        } else {
          speak([{ name: '블랙피스톤 조무래기', lines: ['흥, 기운 차리고 다시 와.'] }]);
        }
      });
    });
  },

  /* ---------- CH.2 관장 광수 ---------- */
  leaderRoute() {
    if (!G.story.gang1Done) {
      sceneSay(['동쪽 길목에 검은 옷 사내가 버티고 있네.', '먼저 그 소란을 정리해 주게. 그다음에 트로피를 걸고 붙지.'], '국도 관장 광수');
      return;
    }
    speak([
      { name: '국도 관장 광수', lines: [
        '소문은 들었네. 조무래기를 쫓아냈다지.',
        '블랙피스톤… 옛날 클래식차를 죄다 사들이더니, 이제는 심장을 뽑고 있어.',
      ] },
      { name: '국도 관장 광수', expr: 'tense', lines: [
        'F40의 ECU에는 르망의 연소 지도가 들어 있지. 맥라렌 F1엔 금박 엔진룸의 흡기 설계가,',
        '시론엔 W16의 부스트 한계가 새겨져 있다네. 셋을 한데 모으면 — 어떤 차도 이기는 괴물이 된다네.',
      ] },
    ], () => {
      sceneBattle('leaderRoute', (res) => {
        if (res === 'win') {
          setStory('badgeRoute');
          speak([
            { name: '국도 관장 광수', lines: [
              '좋은 주행이었네. 국도 트로피를 받게.',
              '다음은 서킷이야. 태훈이가 요즘 신경이 곤두서 있지.',
            ] },
            { name: '국도 관장 광수', expr: 'tense', lines: [
              '풀숲 세 번째 굽이, 아무도 다니지 않는 길 끝에서 진홍색 차체가 숨을 쉬고 있다네.',
              '그 F40이 첫 번째 심장이야. 서킷으로 가기 전에 들러 보게.',
            ] },
          ], () => { objectiveToast(); Snd.play('badge'); });
        } else {
          speak([{ name: '국도 관장 광수', lines: ['아직이군. 차를 더 길들여서 다시 오게.'] }]);
        }
      });
    });
  },

  /* ---------- 라이벌 재대결 ---------- */
  rival2() {
    if (!G.story.badgeRoute) {
      sceneSay(['서킷에 가려면 관장 광수부터 이겨야지.', '난 여기서 기다릴게.'], '라이벌 준');
      return;
    }
    if (G.flags.tr_rival2) {
      sceneSay(TRAINERS.rival2.again, '라이벌 준');
      return;
    }
    speak([
      { name: '라이벌 준', lines: [
        '왔구나. 트로피 하나 땄다며?',
        '나도 그동안 놀지 않았어. 이번엔 진짜다!',
      ] },
    ], () => {
      sceneBattle('rival2', (res) => {
        if (res === 'win') {
          speak([{ name: '라이벌 준', lines: ['또 졌네… 근데 이상하게 기분이 좋아.', '너랑 붙으면 내 차가 조금씩 빨라지는 것 같아.'] }]);
        } else if (res === 'lose') {
          speak([{ name: '라이벌 준', lines: ['이번엔 내가 이겼다! 서킷에서 또 보자.'] }]);
        }
      });
    });
  },

  /* ---------- CH.3 간부 스파크 : 두 번째 단서 ---------- */
  gangSpark() {
    speak([
      { name: '간부 스파크', lines: [
        '서킷을 오염시키는 녀석이 어디에.',
        '맥라렌 F1의 ECU는 이미 내 금고에 있다. 피트 아래, 빛도 들지 않는 금고에.',
        '이 트랙은 오늘부터 블랙피스톤 소유다. 스파크, 간다!',
      ] },
    ], () => {
      sceneBattle('gangSpark', (res) => {
        if (res === 'win') {
          setStory('gangSparkDone');
          setStory('clueMcl');
          speak([
            { name: '간부 스파크', expr: 'tense', lines: [
              '찌직… 내 회로가…',
              '금고는… 아직 안 열었다… 코드는 두목이… BP-ZERO를…',
            ] },
            { name: '차박사', expr: 'tense', lines: [
              'BP-ZERO… 세 대의 ECU를 한 몸에 꿰어 만드는 불법 폭주 머신이군.',
              '맥라렌 F1의 흡기 설계까지 넘어가면, 그 기계는 400km를 넘길지도 모르네.',
            ] },
          ], () => {
            toast('단서 획득 · 맥라렌 F1 ECU', 3.0);
            objectiveToast(); Snd.play('chapter');
          });
        } else {
          speak([{ name: '간부 스파크', lines: ['충전이 부족했나? 다시 와라.'] }]);
        }
      });
    });
  },

  /* ---------- CH.3 중간 위기 : 라이벌 준의 바통 ---------- */
  rivalCrisis() {
    BGM.stop();
    Snd.play('encounter');
    speak([
      { name: '라이벌 준', expr: 'tense', lines: [
        '크윽… 여기 있었어…?',
        '검은 놈들이 피트로 몰려가고 있어. 나 혼자 막았는데… 차가 이렇게 됐어.',
      ] },
      { name: '라이벌 준', expr: 'tense', lines: [
        '엔진이 반쯤 식었어. 이대로면 저 금고를 못 막아. 어떻게 할래?',
      ] },
    ], () => {
      choose([
        '준의 차가 연기를 뿜고 있다. 블랙피스톤 녀석들이 피트 금고로 몰려간다.',
      ], [
        { label: '정면으로 돌파한다' },
        { label: '연료를 나눠 주고 함께 간다' },
        { label: '측면으로 우회해 금고를 먼저 지킨다' },
      ], {
        name: '라이벌 준', expr: 'tense',
        onPick: (i) => {
          if (i === 0) {
            speak([
              { name: '라이벌 준', lines: ['…좋아, 너답다. 나는 여기서 엔진 식히고 있을게.'] },
            ], () => {
              sceneBattle('gangAmbush', (res) => {
                if (res === 'win') {
                  setStory('rivalCrisisDone');
                  const got = giveReward({ k: 'key', id: 'turbo', n: 2 });
                  speak([
                    { name: '라이벌 준', expr: 'win', lines: [
                      '봤지? 네가 뚫고 가면 나도 뚫린다.',
                      '이거 가져가. 터보 키 두 자루. 금고 앞에서 쓸 일이 있을 거야.',
                    ] },
                    { name: '차박사', lines: [
                      '금고는 지켰네. 그리고 기억하게 — 차는 혼자 빠른 것보다, 같이 버티는 게 오래 간다네.',
                    ] },
                  ], () => {
                    toast(`보상 · ${got} · 1,000 크레딧`, 3.0);
                    G.bag.credits += 1000;
                    savePart('bag'); updateHUD();
                    Snd.play('chapter');
                  });
                } else {
                  speak([{ name: '라이벌 준', lines: ['무리했어… 다시 정비하고 가자.'] }]);
                }
              });
            });
          } else if (i === 1) {
            setStory('rivalCrisisDone');
            G.story.rivalBond = true;
            const got = giveReward({ k: 'item', id: 'fuel', n: 1 });
            speak([
              { name: '라이벌 준', expr: 'win', lines: [
                '…이걸 나한테? 미쳤어, 이건 비싼 연료잖아.',
                '고마워. 이걸로 한 번만 더 달려 볼게. 금고 앞에서 보자!',
              ] },
              { fn: () => { BGM.start('field'); } },
              { name: '차박사', lines: [
                '준의 차가 다시 깨어났네. 저 녀석, 은혜를 갚으러 올 걸세.',
                '그리고 이 연료 한 통… 자네 손에 남는 것보다, 저 차에 들어가는 게 어울린다네.',
              ] },
            ], () => {
              toast(`보상 · ${got} · 라이벌과의 유대`, 3.0);
              Snd.play('chapter');
            });
          } else {
            setStory('rivalCrisisDone');
            const got = giveReward({ k: 'credit', n: 800 }) + ' · 일반 차키 3개';
            giveReward({ k: 'key', id: 'basic', n: 3 });
            speak([
              { name: '라이벌 준', expr: 'tense', lines: [
                '우회한다고? …그게 맞아. 지금은 싸울 차가 아니야.',
                '대신 이것들 챙겨. 피트 구석에서 주운 거야. 금고에 쓸 데가 있을 거야.',
              ] },
              { name: '차박사', lines: [
                '영리한 판단일세. 대신 기억하게 — 피한 싸움은 다음에 더 크게 돌아올 수도 있다네.',
              ] },
            ], () => {
              toast(`보상 · ${got}`, 3.0);
              Snd.play('chapter');
            });
          }
        },
      });
    });
  },

  /* ---------- CH.3 관장 태훈 ---------- */
  leaderCircuit() {
    if (!G.story.gangSparkDone) {
      sceneSay(['입구에 검은 옷 사내가 서 있지?', '저걸 치우지 않으면 트랙에 아무도 못 들어와.'], '서킷 관장 태훈');
      return;
    }
    speak([
      { name: '서킷 관장 태훈', lines: [
        '입구를 치워 줘서 고맙다. 관중석이 조용해져서 속이 꽉 막혔거든.',
        '근데 그 녀석들이 왜『이 트랙을 사겠다』고 했는지 알아?',
      ] },
      { name: '서킷 관장 태훈', expr: 'tense', lines: [
        '여기 피트 아래, 옛날 클래식차가 잠든 차고가 있어. 맥라렌 F1이 거기서 30년째 자고 있지.',
        '그 차의 ECU를 노린 거야. 먼저 내 트로피를 가져가 봐. 나도 만만치 않아.',
      ] },
    ], () => {
      sceneBattle('leaderCircuit', (res) => {
        if (res === 'win') {
          setStory('badgeCircuit');
          speak([
            { name: '서킷 관장 태훈', lines: [
              '서킷 트로피다. 트랙을 이해하는 주행이었어.',
              '험로의 민수에게도 소식이 갔을 거야. 다음은 사륜구동의 세계다.',
              '불도저라는 녀석이 길을 막고 있다더군. 조심해.',
            ] },
            { name: '서킷 관장 태훈', expr: 'tense', lines: [
              '피트 아래 금고는 내가 지키고 있을게. 네가 험로에서 시론의 ECU를 지켜 줘.',
              '준이라는 친구도 아까 검은 놈들에게 쫓기던데… 피트 쪽에서 봤어.',
            ] },
          ], () => { objectiveToast(); Snd.play('badge'); });
        } else {
          speak([{ name: '서킷 관장 태훈', lines: ['속도만으로는 안 돼. 코너를 봐.'] }]);
        }
      });
    });
  },

  /* ---------- CH.4 간부 불도저 : 세 번째 단서 ---------- */
  gangDoze() {
    speak([
      { name: '간부 불도저', lines: [
        '험로를 돌아다니는 녀석이 바로 너냐.',
        '이 바위 아래에 시론의 ECU가 묻혀 있다. 내가 파낼 거다.',
        '이 길은 내가 밀어버린다. 차째로 밟히기 싫으면 돌아가. 불도저, 간다!',
      ] },
    ], () => {
      sceneBattle('gangDoze', (res) => {
        if (res === 'win') {
          setStory('gangDozeDone');
          setStory('clueChi');
          speak([
            { name: '간부 불도저', lines: [
              '우우… 엔진이… 꺼진다…',
              '두목은… 진짜 클래식을… 챔피언 서킷으로… 다 모았어…',
            ] },
            { name: '차박사', expr: 'tense', lines: [
              '시론의 ECU까지 확인했군. 이제 세 조각이 모두 어디 있는지 알겠네.',
              '세 번째 심장은 험로 깊은 곳, 바위 그늘에 잠들어 있지.',
            ] },
          ], () => {
            toast('단서 획득 · 부가티 시론 ECU', 3.0);
            objectiveToast(); Snd.play('chapter');
          });
        } else {
          speak([{ name: '간부 불도저', lines: ['흙먼지나 씻고 다시 와라.'] }]);
        }
      });
    });
  },

  /* ---------- CH.4 관장 민수 ---------- */
  leaderOffroad() {
    if (!G.story.gangDozeDone) {
      sceneSay(['길을 막은 녀석부터 치워야 내가 움직이지.', '사륜이 없으면 저기서 못 나온다.'], '험로 관장 민수');
      return;
    }
    speak([
      { name: '험로 관장 민수', lines: [
        '이 진흙밭을 지나온 것만으로도 인정이다.',
        '블랙피스톤은 이 도시의 차를 『보관』하고 있어. 타지도 않으면서.',
      ] },
      { name: '험로 관장 민수', expr: 'tense', lines: [
        '바위 그늘에 시론이 있어. 1,500마력의 심장을 가진 차가 흙먼지 속에 잠들어 있지.',
        '그 ECU가 마지막 조각이야. 놈들이 그걸 갖고 챔피언 서킷으로 갔어.',
        '험로 트로피를 걸고 붙자. 흙 묻는 건 미안해.',
      ] },
    ], () => {
      sceneBattle('leaderOffroad', (res) => {
        if (res === 'win') {
          setStory('badgeOffroad');
          speak([
            { name: '험로 관장 민수', lines: [
              '험로 트로피다. 이제 세 개. 챔피언 서킷에 들어갈 자격이 생겼어.',
              '두목 피스톤이 거기 있어. 그리고… 챔피언 차신도.',
            ] },
            { name: '험로 관장 민수', expr: 'tense', lines: [
              '차신은 무패지만, 짐승이 아니야. 사람이야. 말 걸어 봐.',
              '그리고 피스톤… 놈은 차를 사랑한 적이 없어. 그저 이기고 싶을 뿐이야.',
            ] },
          ], () => { objectiveToast(); Snd.play('badge'); });
        } else {
          speak([{ name: '험로 관장 민수', lines: ['흙은 다시 밟으면 된다. 다시 와.'] }]);
        }
      });
    });
  },

  /* ---------- CH.5 두목 피스톤 : 거래 제안 ---------- */
  bossPiston() {
    if ((G.meta.badges || 0) < 3) {
      sceneSay(['트로피도 없이 여기까지?', '세 개를 모아 오면 그때 대화해 주지.'], '두목 피스톤', null, 'tense');
      return;
    }
    speak([
      { name: '두목 피스톤', expr: 'tense', lines: [
        '세 개의 트로피를 모아서 여기까지 왔군.',
        '나는 차를 사랑해서 모으는 게 아니야. 시간을 모으는 거야.',
        '세 대의 전설이 가진 심장 — F40의 연소 지도, 맥라렌의 흡기, 시론의 부스트 한계.',
      ] },
      { name: '두목 피스톤', expr: 'tense', lines: [
        'BP-ZERO. 세 심장을 한 몸에 꿰면, 이 도시의 어떤 차도 나를 이기지 못해.',
        '그 심장들을 내게 넘겨라. 대신 너에게는 아무도 가본 적 없는 속도를 주지.',
        '…어떻게 할 텐가?',
      ] },
    ], () => {
      choose([
        '피스톤이 손을 내밀고 있다. 뒤편에는 세 대의 전설이 묶여 있다.',
      ], [
        { label: '제안을 거절하고 정면으로 맞선다' },
        { label: '“그 속도, 혼자 쓰지도 못할 거면서.” 도발한다' },
      ], {
        name: '두목 피스톤', expr: 'tense',
        onPick: (i) => {
          if (i === 0) {
            speak([
              { name: '두목 피스톤', lines: [
                '거절인가. 그 눈이 좋군. 그럼 여기서 날 멈춰 봐라.',
              ] },
            ], () => bossBattlePhase(false));
          } else {
            speak([
              { name: '두목 피스톤', expr: 'tense', lines: [
                '…혼자 쓰지 못한다고?',
                '건방진 주행이군. 그럼 네 차로 내 BP-ZERO의 시험차가 되어라!',
              ] },
            ], () => bossBattlePhase(true));
          }
        },
      });
    });
  },

  /* ---------- CH.5 챔피언 차신 ---------- */
  champ() {
    if (!G.story.bossDone) {
      sceneSay(['두목이 아직 갑판 위에 있군.', '그를 먼저 정리하고 오게.'], '챔피언 차신', null, 'tense');
      return;
    }
    if (!G.story.rivalSeaDone) {
      sceneSay(['…아직 자네 차례가 아니군.', '남쪽 바다, 선셋 하버의 도전장부터 마치고 오게.'], '챔피언 차신', null, 'tense');
      return;
    }
    speak([
      { name: '챔피언 차신', lines: [
        '…드디어 왔군.',
        '네 개의 트로피, 그리고 피스톤을 멈춘 주행. 이 서킷의 주인이 될 자격은 충분하지.',
      ] },
      { name: '챔피언 차신', expr: 'tense', lines: [
        '나는 3년 동안 이 자리에 앉아 아무도 이기지 못하게 했다.',
        '하지만 나는 차를 묶어 두지 않았어. 기다렸지. 나를 이길 차를.',
        '이 서킷의 마지막 상대는 나다. 마지막 행운을 빈다.',
      ] },
    ], () => {
      sceneBattle('champ', (res) => {
        if (res === 'lose') {
          speak([{ name: '챔피언 차신', lines: ['좋은 주행이었네.', '차는 더 달릴 수 있다네. 다시 오게.'] }]);
        }
      });
    });
  },

  /* ---------- 히든: 전설 마스터 차박사 ---------- */
  legendMaster() {
    if (legendsCaught() < 3) {
      sceneSay(['세 대의 전설이 모두 자네 곁에 모이면, 그때 마지막 이야기를 하지.'], '차박사');
      return;
    }
    if (!G.story.champDone) {
      sceneSay(['챔피언을 이기고 나서 오게. 그다음에 내 이야기를 들려주지.'], '차박사');
      return;
    }
    BGM.stop();
    Snd.play('badge');
    flash('#ffe9a8', 0.4);
    speak([
      { name: '차박사', lines: [
        '세 대의 전설이 모두 자네 곁에 있군. F40, 맥라렌 F1, 그리고 시론.',
        '그 심장들이 자네를 주인으로 인정했다는 뜻이지.',
      ] },
      { name: '차박사', expr: 'tense', lines: [
        '나는 40년 동안 이 세 대를 지켜 왔네. 팔지도, 팔리게 하지도 않았지.',
        '하지만 지키기만 해서는 차가 늙기만 한다는 걸, 자네를 보며 알았네.',
        '마지막으로 한 번만 — 나와 달려 주겠나? 내가 가진 마지막 주행일세.',
      ] },
    ], () => {
      sceneBattle('legendMaster', (res) => {
        if (res === 'win') {
          setStory('masterDone');
          G.meta.title = '전설의 마스터';
          savePart('meta');
          const got = giveReward({ k: 'key', id: 'master', n: 3 });
          speak([
            { name: '차박사', expr: 'win', lines: [
              '…하하. 40년을 달려도 이런 주행은 처음이네.',
              '전설은 차고에 있는 게 아니라, 달리는 사람 곁에 있는 거였어.',
              '자네는 이제 전설의 마스터일세. 그 이름, 마음껏 자랑하게.',
            ] },
          ], () => {
            toast(`칭호 획득 · 전설의 마스터 · ${got}`, 3.4);
            Snd.play('victory');
            updateHUD();
          });
        } else {
          speak([{ name: '차박사', expr: 'tense', lines: [
            '아직이군. 전설은 그렇게 쉽게 넘겨주지 않는다네.',
            '파티를 정비하고 다시 오게. 기다리겠네.',
          ] }]);
        }
      });
    });
  },

  /* ---------- 엔딩 ---------- */
  ending() {
    setStory('ending');
    G.mode = 'ENDING';
    UI.end = { phase: 'flash', t: 0, scroll: 0 };
    BGM.stop();
    Snd.play('victory');
  },

  /* ---------- CH.7 해안의 도전장: 남쪽 출구에서 ---------- */
  coastLetter() {
    if (!G.story.bossDone) return;   /* 두목 피스톤을 막기 전에는 아무 일도 일어나지 않는다 */
    Snd.play('chapter');
    speak([
      { name: '차박사', lines: [
        '잠깐, 자네. 남쪽 바다에서 편지가 왔네.',
        '보낸 이는 선셋 하버의 항구 관장, 해랑.',
      ] },
      { name: '차박사', expr: 'tense', lines: [
        '「바다를 지키는 자는 바람을 안다. 세 관장을 이긴 주행에게 도전장을 보낸다.」',
        '남쪽 해안 국도를 따라가면 항구 마을이 나오지. 트로피를 하나 더 받아 볼 텐가?',
      ] },
    ], () => {
      setStory('coastLetter');
      objectiveToast();
      Snd.play('chapter');
    });
  },

  /* ---------- CH.7 항구 관장 해랑 ---------- */
  leaderCoast() {
    if (!G.story.coastLetter) {
      sceneSay(['바다는 준비된 자만 부른다네. …준비가 되면 다시 오게.'], '항구 관장 해랑');
      return;
    }
    speak([
      { name: '항구 관장 해랑', lines: [
        '바다가 부른 손님이구나. 국도·서킷·험로를 모두 이긴 주행이라지.',
        '이 항구의 바람은 빠른 차만 통과시켜. 내 해안 트로피를 걸고 붙어 보자.',
      ] },
    ], () => {
      sceneBattle('leaderCoast', (res) => {
        if (res === 'win') {
          setStory('badgeCoast');
          speak([
            { name: '항구 관장 해랑', lines: [
              '…바람을 읽는 주행이었어. 해안 트로피를 받아 가.',
              '이제 이 항구에도 네 이름이 기억될 거야.',
            ] },
            { name: '항구 관장 해랑', expr: 'tense', lines: [
              '한 가지 더. 부두 끝에 너를 기다리는 친구가 있어.',
              '자존심이 센 녀석이라구. 말을 걸어 봐.',
            ] },
          ], () => { objectiveToast(); Snd.play('badge'); });
        } else {
          speak([{ name: '항구 관장 해랑', lines: ['파도를 읽지 못하면 바람도 읽을 수 없지. 정비하고 다시 오렴.'] }]);
        }
      });
    });
  },

  /* ---------- CH.7 부두의 라이벌 준 ---------- */
  rivalSea() {
    if (!G.story.badgeCoast) {
      sceneSay(['…아직 네 차례가 아니야. 해안 트로피를 먼저 따 오라고.'], '라이벌 준');
      return;
    }
    if (G.flags.tr_rivalSea) {
      sceneSay(TRAINERS.rivalSea.again, '라이벌 준');
      return;
    }
    speak([
      { name: '라이벌 준', lines: [
        '…왔구나. 나도 이 바다까지 따라왔어.',
        '세 관장을 모두 이겼다며? 나는 여기서 바람을 이기려고 달렸어.',
        '마지막이야. 네가 제일 아끼는 자동차로 붙어 보자!',
      ] },
    ], () => {
      sceneBattle('rivalSea', (res) => {
        if (res === 'win') {
          setStory('rivalSeaDone');
          G.meta.title = '해안의 마스터';
          savePart('meta');
          speak([
            { name: '라이벌 준', lines: [
              '…역시 강하네. 이번에도 내가 졌어.',
              '근데 이상하지? 지는 게 이렇게 시원한 건 처음이야.',
            ] },
            { name: '라이벌 준', expr: 'win', lines: [
              '다음엔 바다 너머에서 보자. 그때는 내가 이길 거야.',
            ] },
            { name: '차박사', lines: [
              '바다까지 온 주행자여… 자네는 이제 ‘해안의 마스터’일세.',
              '바다는 끝이 아니라 다음 길의 시작이라고, 해랑도 그랬다네.',
            ] },
          ], () => {
            toast('칭호 획득 · 해안의 마스터', 3.4);
            Snd.play('victory');
            updateHUD();
          });
        } else if (res === 'lose') {
          speak([{ name: '라이벌 준', lines: ['이번엔 내가 이겼다! …역시 바다는 넓구나.'] }]);
        }
      });
    });
  },

  /* ---------- CH.8 월드 투어 데스크 ---------- */
  tourDesk() {
    const go = (i) => { G.scene = null; doWarp(GP_DESTS[i]); };
    if (!G.story.gpStart) {
      speak([
        { name: '월드 투어 데스크', lines: [
          '손님, 해안의 마스터시군요!',
          '세계 그랑프리 초청장이 도착했습니다. 모나코, 뉘르부르크링, 도쿄, 라스베이거스 — 어느 곳이든 바로 떠날 수 있어요.',
          '참, 요즘 블랙피스톤 잔당이 세계 트로피를 노리고 곳곳을 돌아다닌대요. 만나면 조심하세요.',
        ] },
      ], () => {
        setStory('gpStart');
        objectiveToast();
        choose(['어느 대륙의 그랑프리로 떠날까요?'], GP_OPTIONS, { name: '월드 투어 데스크', onPick: go });
      });
    } else {
      choose(['또 떠나실 건가요? 어디로 모실까요.'], GP_OPTIONS, { name: '월드 투어 데스크', onPick: go });
    }
  },

  /* ---------- CH.8 모나코 그랑프리 ---------- */
  gpMonaco() {
    speak([
      { name: '모나코 챔피언 샤를', lines: [
        '아, 소문의 주행자. 해안의 마스터가 몬테카를로까지 왔군.',
        '이 거리는 1미터도 방심하면 벽이야. 구경하다간 못 나가.',
      ] },
      { name: '모나코 챔피언 샤를', expr: 'tense', lines: [
        '그랑프리 트로피가 걸려 있어. 한 바퀴, 내 차들과 달려 볼까?',
      ] },
    ], () => {
      sceneBattle('gpMonaco', (res) => {
        if (res === 'win') {
          setStory('gpMonaco');
          speak([
            { name: '모나코 챔피언 샤를', lines: [
              '…멋진 라인이다. 몬테카를로의 벽도 널 비켜 갔군.',
              '모나코 그랑프리 트로피를 받아 가. 다음 대륙에서도 행운을 빌지.',
            ] },
          ], () => { checkGPAll(); objectiveToast(); Snd.play('badge'); });
        } else {
          speak([{ name: '모나코 챔피언 샤를', lines: ['코너에서 바깥으로 밀려났군. 벽을 너무 의식했어.'] }]);
        }
      });
    });
  },

  /* ---------- CH.8 뉘르부르크링 ---------- */
  gpNurburg() {
    speak([
      { name: '뉘르부르크 챔피언 한스', lines: [
        '여기가 그린 헬이야. 20km가 넘는 숲길, 코너는 수백 개지.',
        '이 길을 제대로 달린 사람은 평생 잊지 못하지.',
      ] },
      { name: '뉘르부르크 챔피언 한스', expr: 'tense', lines: [
        '그랑프리 트로피, 여기 숲속에 숨겨 뒀다. 내 차들을 이겨야 받을 수 있어!',
      ] },
    ], () => {
      sceneBattle('gpNurburg', (res) => {
        if (res === 'win') {
          setStory('gpNurburg');
          speak([
            { name: '뉘르부르크 챔피언 한스', lines: [
              '…해냈군. 숲이 자네 편을 들어줬어.',
              '뉘르부르크링 그랑프리 트로피를 받아 가게.',
            ] },
          ], () => { checkGPAll(); objectiveToast(); Snd.play('badge'); });
        } else {
          speak([{ name: '뉘르부르크 챔피언 한스', lines: ['안개에 길을 잃었군. 브레이크를 조금 일찍 밟게.'] }]);
        }
      });
    });
  },

  /* ---------- CH.8 도쿄 그랑프리 ---------- */
  gpTokyo() {
    speak([
      { name: '도쿄 챔피언 렌', lines: [
        '시부야의 스크램블, 밤의 고속도로… 도쿄의 길은 빛으로 가득하지.',
        '그 빛을 읽는 자만이 여기서 앞설 수 있어.',
      ] },
      { name: '도쿄 챔피언 렌', expr: 'tense', lines: [
        '그랑프리 트로피가 갖고 싶어? 먼저 내 차들을 넘어 봐!',
      ] },
    ], () => {
      sceneBattle('gpTokyo', (res) => {
        if (res === 'win') {
          setStory('gpTokyo');
          speak([
            { name: '도쿄 챔피언 렌', lines: [
              '…빛을 다 읽었네. 네온이 널 따라온 것 같아.',
              '도쿄 그랑프리 트로피, 받아.',
            ] },
          ], () => { checkGPAll(); objectiveToast(); Snd.play('badge'); });
        } else {
          speak([{ name: '도쿄 챔피언 렌', lines: ['빛에 눈이 멀었어. 다음엔 코너를 봐.'] }]);
        }
      });
    });
  },

  /* ---------- CH.8 라스베이거스 그랑프리 ---------- */
  gpVegas() {
    speak([
      { name: '라스베이거스 챔피언 잭', lines: [
        '웰컴 투 라스베이거스! 이 거리에선 베팅이 곧 엑셀이야.',
        '한 판에 걸겠어? 아니면 끝까지 버티겠어?',
      ] },
      { name: '라스베이거스 챔피언 잭', expr: 'tense', lines: [
        '내 트로피는 공짜가 아니야. 내 차들하고 한 판 붙어!',
      ] },
    ], () => {
      sceneBattle('gpVegas', (res) => {
        if (res === 'win') {
          setStory('gpVegas');
          speak([
            { name: '라스베이거스 챔피언 잭', lines: [
              '…하, 전원을 다 걸었는데 나왔네.',
              '라스베이거스 그랑프리 트로피, 가져가!',
            ] },
          ], () => { checkGPAll(); objectiveToast(); Snd.play('badge'); });
        } else {
          speak([{ name: '라스베이거스 챔피언 잭', lines: ['오늘은 운이 없었나 보군. 한 판 더 걸어?'] }]);
        }
      });
    });
  },

  /* ---------- CH.8 세계 챔피언 슈마허 ---------- */
  gpWorld() {
    if (GP_KEYS.filter(k => G.story[k]).length < 4) {
      sceneSay(['네 개의 트로피를 모두 모아 오면, 내가 기다리지.'], '세계 챔피언 슈마허');
      return;
    }
    BGM.stop();
    Snd.play('badge');
    flash('#ffe9a8', 0.4);
    speak([
      { name: '세계 챔피언 슈마허', lines: [
        '트로피 네 개를 모두 모았다고? …대단한 주행이군.',
        '나는 일곱 번 세계 챔피언에 올랐다. 세계의 모든 트랙이 내 이름을 기억하지.',
      ] },
      { name: '세계 챔피언 슈마허', expr: 'tense', lines: [
        '마지막으로 묻겠다. 가장 완벽한 한 랩은 어디에서 나온다고 생각하나?',
        '…입으로 답하지 않아도 좋다. 달려서 보여 주게.',
      ] },
    ], () => {
      sceneBattle('gpWorld', (res) => {
        if (res === 'win') {
          setStory('gpFinal');
          G.meta.title = '세계 챔피언';
          savePart('meta');
          speak([
            { name: '세계 챔피언 슈마허', expr: 'win', lines: [
              '…답은 매일의 완벽한 한 랩이 쌓여 만들어진다는 것이군.',
              '네 개의 트로피, 그리고 나를 넘어선 주행 — 오늘부터 자네가 세계 챔피언이다.',
            ] },
            { name: '차박사', lines: [
              '해안 너머 세계까지… 자네는 정말 끝까지 가는군.',
              '이제 전 세계가 자네 이름을 기억할 걸세.',
            ] },
          ], () => {
            runWorldEnding();
          });
        } else {
          speak([{ name: '세계 챔피언 슈마허', expr: 'tense', lines: ['아직 세계는 넓군. 정비하고 다시 오게.'] }]);
        }
      });
    });
  },
  /* ---------- 전설의 카 힌트 NPC ---------- */
  hintF40() {
    if (G.story.epF40) {
      sceneSay(['숲 북쪽 끝… 그 붉은 차가 기다리고 있을 거야.', '해안에 가기 전에 한번 붙어 보는 것도 좋겠군.'], '국도 트럭 기사');
      return;
    }
    if (!G.story.bossDone) {
      sceneSay(['…트럭 몰다가 들은 소문인데, 요즘 국도에 검은 옷들이 어슬렁거려서 말이야.', '좀 있다가 다시 얘기해 줄게.'], '국도 트럭 기사');
      return;
    }
    if (!G.story.hintF40) {
      setStory('hintF40');
      speak([
        { name: '국도 트럭 기사', lines: [
          '아까도 풀숲 북쪽에서 붉은 차가 안개처럼 스쳐 갔어.',
          '타이어 자국이 세 군데나 남아 있더군. 북서쪽 풀숲, 동쪽 숲길, 남쪽 언덕 아래.',
          '세 자국을 다 찾으면, 그 유령이 모습을 드러낼지도 몰라.',
        ] },
      ], () => { toast('숨은 표식 3곳을 찾아보자', 2.4); });
    } else {
      sceneSay(['북서쪽 풀숲, 동쪽 숲길, 남쪽 언덕 아래… 붉은 타이어 자국 세 곳을 찾으면 돼.'], '국도 트럭 기사');
    }
  },

  hintMclaren() {
    if (G.story.epMclaren) {
      sceneSay(['3번 피트 문은 이미 열려 있네. 안에서 기다리고 있겠지.'], '옛 피트지기');
      return;
    }
    if (!G.story.badgeCoast) {
      sceneSay(['…자네, 아직은 이 피트를 쓸 때가 아닌가 보군.', '해안의 바람을 만나고 나서 다시 오게.'], '옛 피트지기');
      return;
    }
    if (!G.story.hintMclaren) {
      setStory('hintMclaren');
      speak([
        { name: '옛 피트지기', lines: [
          '저기 3번 피트가 20년 전부터 잠겨 있지.',
          '그 안에 오렌지색 차가 묻혀 있다는 소문이야. 옛 기록 쪽지 세 장이 트랙 곳곳에 떨어져 있지.',
          '북쪽 관중석 뒤, 서쪽 피트 벽, 남쪽 타이어 더미. 세 장을 모으면 문이 열릴 거야.',
        ] },
      ], () => { toast('숨은 기록 3장을 찾아보자', 2.4); });
    } else {
      sceneSay(['북쪽 관중석 뒤, 서쪽 피트 벽, 남쪽 타이어 더미… 기록 쪽지 세 장이 그곳에 있지.'], '옛 피트지기');
    }
  },

  hintChiron() {
    if (G.story.epChiron) {
      sceneSay(['바위 그늘에 푸른 차가… 자네가 있었군. 기다리게.'], '험로 광산지기');
      return;
    }
    if (!G.story.ending) {
      sceneSay(['험로 깊은 곳은 위험하니, 챔피언이 되고 나서 오게나.'], '험로 광산지기');
      return;
    }
    if (!G.story.hintChiron) {
      setStory('hintChiron');
      speak([
        { name: '험로 광산지기', lines: [
          '챔피언이 된 주행자가 왔구나. 마침 소문이 하나 돌고 있지.',
          '바위 그늘에 푸른 차가 잠들어 있는데, 검은 옷 잔당들이 먼저 그쪽을 뒤지고 있더군.',
          '검은 옷 흔적 세 군데를 따라가면 그들이 뭘 하고 있는지 알 수 있을 거야.',
        ] },
      ], () => { toast('검은 옷의 흔적 3곳을 찾아보자', 2.4); });
    } else {
      sceneSay(['북서쪽 바위, 북동쪽 풀숲, 가운데 풀숲… 검은 옷의 흔적 세 곳을 찾아보게.'], '험로 광산지기');
    }
  },

}

/* 두목전: 도발 여부에 따라 전투 보상이 달라진다 */
function bossBattlePhase(provoked) {
  sceneBattle('bossPiston', (res) => {
    if (res === 'win') {
      setStory('bossDone');
      const extra = provoked
        ? giveReward({ k: 'credit', n: 1500 }) + ' · 터보 키 2개'
        : giveReward({ k: 'key', id: 'master', n: 1 }) + '';
      if (provoked) giveReward({ k: 'key', id: 'turbo', n: 2 });
      speak([
        { name: '두목 피스톤', lines: [
          '…진짜로 멈추는군.',
          provoked ? '도발에 넘어간 건 나였어. 인정하지.' : '좋다. 클래식차들을 돌려주겠다. 원하는 사람들 곁으로.',
          'BP-ZERO는… 아직 완성되지 않았어. 세 대의 ECU가 모두 네 손에 있으니까.',
        ] },
        { name: '두목 피스톤', expr: 'tense', lines: [
          '챔피언 차신이 기다리고 있어. 그도 클래식차를 사랑하지.',
          '나와는 다르게 지키는 방식으로. …가 봐라.',
        ] },
        { name: '차박사', expr: 'tense', lines: [
          provoked ? '도발은 위험했지만, 결과로 증명했군. 이건 자네 몫일세.' : '흔들리지 않았군. 이건 자네 몫일세.',
        ] },
      ], () => {
        toast(`보상 · ${extra}`, 3.0);
        objectiveToast();
        Snd.play('chapter');
      });
    } else {
      speak([{ name: '두목 피스톤', lines: ['그 정도 낭만으론 아무것도 지키지 못해.'] }]);
    }
  });
}
