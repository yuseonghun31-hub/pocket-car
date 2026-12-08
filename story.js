/* =========================================================
   POCKET CAR — story.js
   챕터 · 목표 · 이벤트 연출 · 엔딩 트리거
   ========================================================= */

/* ---------------- 목표(퀘스트) ---------------- */
const STAGES = [
  { id: 'rival1', chapter: 1, title: '첫 시동', where: '모터 타운',
    text: '연구소 앞에서 라이벌 준과 첫 승부를 치러라', npc: 'rival1' },
  { id: 'gang1Done', chapter: 2, title: '국도 풀숲의 검은 그림자', where: '국도 풀숲',
    text: '동쪽 길목을 막은 블랙피스톤 조무래기를 쫓아내라', npc: 'gang1' },
  { id: 'badgeRoute', chapter: 2, title: '국도 풀숲의 검은 그림자', where: '국도 풀숲',
    text: '국도 관장 광수에게 도전해 국도 배지를 얻어라', npc: 'leaderRoute' },
  { id: 'gangSparkDone', chapter: 3, title: '서킷의 스파크', where: '서킷 · 고속도로',
    text: '서킷 입구를 막은 간부 스파크를 쫓아내라', npc: 'gangSpark' },
  { id: 'badgeCircuit', chapter: 3, title: '서킷의 스파크', where: '서킷 · 고속도로',
    text: '서킷 관장 태훈에게 도전해 서킷 배지를 얻어라', npc: 'leaderCircuit' },
  { id: 'gangDozeDone', chapter: 4, title: '험로의 불도저', where: '험로 · 오프로드',
    text: '험로를 막은 간부 불도저를 막아라', npc: 'gangDoze' },
  { id: 'badgeOffroad', chapter: 4, title: '험로의 불도저', where: '험로 · 오프로드',
    text: '험로 관장 민수에게 도전해 험로 배지를 얻어라', npc: 'leaderOffroad' },
  { id: 'bossDone', chapter: 5, title: '챔피언 서킷', where: '챔피언 서킷',
    text: '챔피언 서킷에서 두목 피스톤을 막아라', npc: 'bossPiston' },
  { id: 'champDone', chapter: 5, title: '챔피언 서킷', where: '챔피언 서킷',
    text: '챔피언 차신에게 도전하라', npc: 'champ' },
  { id: 'ending', chapter: 6, title: '포켓카 마스터', where: '전국',
    text: '도감을 완성하고 전당등록을 노려라', npc: null },
];

function objective() {
  for (const s of STAGES) {
    if (s.id === 'ending') {
      if (!G.story.ending) return s;
      return { ...s, text: `도감 ${dexCount()}/${DEX_TOTAL} · 전당등록 완료` };
    }
    if (!G.story[s.id]) return s;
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

/* ---------------- 대사 큐 ---------------- */
function speak(list, done) {
  let i = 0;
  const step = () => {
    if (i >= list.length) { G.scene = null; if (done) done(); return; }
    const it = list[i++];
    if (it.fn) { it.fn(); step(); return; }
    say(it.lines || [it.text || '...'], { name: it.name, onDone: step });
  };
  step();
}

/* ---------------- 스토리 지점(밟으면 발생) ---------------- */
const STORY_SPOTS = {
  route1: { '31,13': 'gang1' },
  circuit: { '6,12': 'gangSpark' },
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
  gangSpark: 'gangSparkDone',
  leaderCircuit: 'badgeCircuit',
  gangDoze: 'gangDozeDone',
  leaderOffroad: 'badgeOffroad',
  bossPiston: 'bossDone',
  champ: 'champDone',
  ending: 'ending',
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
function sceneSay(lines, name, done) {
  say(lines, { name, onDone: () => { G.scene = null; if (done) done(); } });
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
  G.scene = { id: 'legend' };
  BGM.stop();
  Snd.play('encounter');
  flash('#ffe9a8', 0.45);
  shakeScreen(0.5, 4);
  const lines = ['주변 소리가 뚝 끊겼다. 풀숲이 숨을 죽인다.']
    .concat(car.lore || [])
    .concat([`전설의 ${car.name} — Lv.${car.lv}`, '지금 말을 걸면 배틀이 시작된다. 차키를 준비했는지 확인하자.']);
  say(lines, {
    name: '???',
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
            { name: '라이벌 준', lines: [
              '크윽… 내 차가…!',
              '좋아, 인정한다. 첫 승부는 네가 가져가.',
              '이거 받아. 첫 승부 기념비야. 다음엔 안 진다!',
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

  /* ---------- CH.2 조무래기 ---------- */
  gang1() {
    speak([
      { name: '블랙피스톤 조무래기', lines: [
        '어이, 꼬마. 이 길은 우리가 쓴다.',
        '요즘 옛날 클래식차는 다 우리 두목 거야. 감히 손대?',
        '차키 같은 걸 던지고 다니는 애는 그냥 보내 줄 수 없지!',
      ] },
    ], () => {
      sceneBattle('gang1', (res) => {
        if (res === 'win') {
          setStory('gang1Done');
          speak([
            { name: '블랙피스톤 조무래기', lines: [
              '이런… 이건 우리 두목이 알면 난 끝장이야…',
              '이봐, 관장 광수한테 가 봐. 우리 얘기를 하고 있더라고.',
            ] },
          ], () => { objectiveToast(); Snd.play('chapter'); });
        } else {
          speak([{ name: '블랙피스톤 조무래기', lines: ['흥, 기운 차리고 다시 와.'] }]);
        }
      });
    });
  },

  /* ---------- CH.2 관장 광수 ---------- */
  leaderRoute() {
    if (!G.story.gang1Done) {
      sceneSay(['국도 관장 광수: 동쪽 길목에 검은 옷 사내가 버티고 있네.', '먼저 그 소란을 정리해 주게. 그다음에 배지를 걸고 붙지.'], '국도 관장 광수');
      return;
    }
    speak([
      { name: '국도 관장 광수', lines: [
        '소문은 들었네. 조무래기를 쫓아냈다지.',
        '블랙피스톤… 옛날 클래식차를 죄다 사들이더니, 이제는 길까지 막고 있어.',
        '배지는 실력 있는 자에게만 준다네. 준비됐나?',
      ] },
    ], () => {
      sceneBattle('leaderRoute', (res) => {
        if (res === 'win') {
          setStory('badgeRoute');
          speak([
            { name: '국도 관장 광수', lines: [
              '좋은 주행이었네. 국도 배지를 받게.',
              '다음은 서킷이야. 태훈이가 요즘 신경이 곤두서 있지.',
              '블랙피스톤 간부가 서킷 입구를 막고 있다는 소식도 들렸네.',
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
        '왔구나. 배지 하나 땄다며?',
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

  /* ---------- CH.3 간부 스파크 ---------- */
  gangSpark() {
    speak([
      { name: '간부 스파크', lines: [
        '서킷을 오염시키는 녀석이 어디에.',
        '이 트랙은 오늘부터 블랙피스톤 소유다.',
        '스파크, 간다!',
      ] },
    ], () => {
      sceneBattle('gangSpark', (res) => {
        if (res === 'win') {
          setStory('gangSparkDone');
          speak([
            { name: '간부 스파크', lines: [
              '찌직… 내 회로가…',
              '두목이 클래식 컬렉션을 완성하면 이 도시는 끝이야.',
              '두목은 챔피언 서킷을 노리고 있어. 막을 수 있다면 막아 봐.',
            ] },
          ], () => { objectiveToast(); Snd.play('chapter'); });
        } else {
          speak([{ name: '간부 스파크', lines: ['충전이 부족했나? 다시 와라.'] }]);
        }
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
        '여기 서킷 아래, 옛날 클래식차가 잠든 차고가 있어. 그걸 노린 거야.',
        '먼저 내 배지를 가져가 봐. 나도 만만치 않아.',
      ] },
    ], () => {
      sceneBattle('leaderCircuit', (res) => {
        if (res === 'win') {
          setStory('badgeCircuit');
          speak([
            { name: '서킷 관장 태훈', lines: [
              '서킷 배지다. 트랙을 이해하는 주행이었어.',
              '험로의 민수에게도 소식이 갔을 거야. 다음은 사륜구동의 세계다.',
              '불도저라는 녀석이 길을 막고 있다더군. 조심해.',
            ] },
          ], () => { objectiveToast(); Snd.play('badge'); });
        } else {
          speak([{ name: '서킷 관장 태훈', lines: ['속도만으로는 안 돼. 코너를 봐.'] }]);
        }
      });
    });
  },

  /* ---------- CH.4 간부 불도저 ---------- */
  gangDoze() {
    speak([
      { name: '간부 불도저', lines: [
        '험로를 돌아다니는 녀석이 바로 너냐.',
        '이 길은 내가 밀어버린다. 차째로 밟히기 싫으면 돌아가.',
        '불도저, 간다!',
      ] },
    ], () => {
      sceneBattle('gangDoze', (res) => {
        if (res === 'win') {
          setStory('gangDozeDone');
          speak([
            { name: '간부 불도저', lines: [
              '우우… 엔진이… 꺼진다…',
              '두목은… 진짜 클래식을… 어디로… 데려갔지…',
            ] },
          ], () => { objectiveToast(); Snd.play('chapter'); });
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
        '난 그게 가장 싫다. 차는 달려야 하거든.',
        '험로 배지를 걸고 붙자. 흙 묻는 건 미안해.',
      ] },
    ], () => {
      sceneBattle('leaderOffroad', (res) => {
        if (res === 'win') {
          setStory('badgeOffroad');
          speak([
            { name: '험로 관장 민수', lines: [
              '험로 배지다. 이제 세 개. 챔피언 서킷에 들어갈 자격이 생겼어.',
              '두목 피스톤이 거기 있어. 그리고… 챔피언 차신도.',
              '차신은 무패지만, 짐승이 아니야. 사람이야. 말 걸어 봐.',
            ] },
          ], () => { objectiveToast(); Snd.play('badge'); });
        } else {
          speak([{ name: '험로 관장 민수', lines: ['흙은 다시 밟으면 된다. 다시 와.'] }]);
        }
      });
    });
  },

  /* ---------- CH.5 두목 피스톤 ---------- */
  bossPiston() {
    if ((G.meta.badges || 0) < 3) {
      sceneSay(['배지도 없이 여기까지?', '세 개를 모아 오면 그때 대화해 주지.'], '두목 피스톤');
      return;
    }
    speak([
      { name: '두목 피스톤', lines: [
        '세 개의 배지를 모아서 여기까지 왔군.',
        '나는 차를 사랑해서 모으는 게 아니야. 시간을 모으는 거야.',
        '이 도시의 마지막 클래식차들은, 내 밑에서 영영 서 있게 될 거다.',
        '그 낭만이 불편하면, 지금 여기서 날 멈춰 봐라.',
      ] },
    ], () => {
      sceneBattle('bossPiston', (res) => {
        if (res === 'win') {
          setStory('bossDone');
          speak([
            { name: '두목 피스톤', lines: [
              '…진짜로 멈추는군.',
              '좋다. 클래식차들을 돌려주겠다. 원하는 사람들 곁으로.',
              '차는 달려야 한다는 그 말, 지금은 인정하지.',
              '챔피언 차신이 기다리고 있어. 그도 클래식차를 사랑하지. 너와는 다르게 지키는 방식으로.',
            ] },
          ], () => { objectiveToast(); Snd.play('chapter'); });
        } else {
          speak([{ name: '두목 피스톤', lines: ['그 정도 낭만으론 아무것도 지키지 못해.'] }]);
        }
      });
    });
  },

  /* ---------- CH.5 챔피언 차신 ---------- */
  champ() {
    if (!G.story.bossDone) {
      sceneSay(['두목이 아직 갑판 위에 있군.', '그를 먼저 정리하고 오게.'], '챔피언 차신');
      return;
    }
    speak([
      { name: '챔피언 차신', lines: [
        '…드디어 왔군.',
        '세 개의 배지, 그리고 피스톤을 멈춘 주행.',
        '나는 3년 동안 이 자리에 앉아 아무도 이기지 못하게 했다.',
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

  /* ---------- 엔딩 ---------- */
  ending() {
    setStory('ending');
    G.mode = 'ENDING';
    UI.end = { phase: 'flash', t: 0, scroll: 0 };
    BGM.stop();
    Snd.play('victory');
  },
};
