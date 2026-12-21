/* =========================================================
   POCKET CAR — data.js
   역대 자동차 도감 RPG · 26개 제조사 61종 (전설의 카 3종 포함)
   ========================================================= */

const TYPES = {
  classic: { name: '클래식', short: '클래식', color: '#c99a2e', dark: '#6d4f11', ink: '#2a1e04', icon: '⚙' },
  sport:   { name: '스포츠', short: '스포츠', color: '#e0502e', dark: '#6d1f10', ink: '#fff6f0', icon: '▲' },
  offroad: { name: '오프로드', short: '오프로드', color: '#6f9a3a', dark: '#2f4a13', ink: '#f4fff0', icon: '■' },
  muscle:  { name: '머슬', short: '머슬', color: '#b0312f', dark: '#4d1211', ink: '#fff2f0', icon: '◆' },
  ev:      { name: '전동', short: '전동', color: '#2f9ad6', dark: '#123c53', ink: '#f2fbff', icon: '⚡' },
};
const TYPE_ORDER = ['classic', 'sport', 'offroad', 'muscle', 'ev'];

/* ---------------- 차량 등급 (C · B · A · S · L) ----------------
   종족값 합 · 포획률 · 성장 속도(EXP 계수)가 등급을 따른다.
   같은 레벨이라도 등급이 높을수록 강하지만, 그만큼 늦게 크고 잡기 어렵다.
*/
const GRADES = {
  C: { name: '일반', color: '#8f9aa2', ink: '#12181c', band: [220, 245], expMult: 0.9,  catchMult: 1.0 },
  B: { name: '고급', color: '#4a90c8', ink: '#0c1620', band: [255, 275], expMult: 1.0,  catchMult: 1.0 },
  A: { name: '희귀', color: '#9460c0', ink: '#140d1c', band: [285, 310], expMult: 1.1,  catchMult: 1.0 },
  S: { name: '슈퍼', color: '#d8a62a', ink: '#1c1408', band: [325, 345], expMult: 1.25, catchMult: 1.0 },
  L: { name: '전설', color: '#d8453a', ink: '#fff4e8', band: [365, 395], expMult: 1.4,  catchMult: 1.0 },
};
const GRADE_ORDER = ['C', 'B', 'A', 'S', 'L'];

function gradeOf(model) { return (model && GRADES[model.grade]) ? model.grade : 'C'; }
function gradeInfo(g) { return GRADES[g] || GRADES.C; }
function gradeExpMult(g) { return gradeInfo(g).expMult; }
function carPower(model) {
  const s = model.stats;
  return s.hp + s.atk + s.def + s.spd;
}

/* 가방 아이템 표시 이름 */
const ITEM_INFO = {
  booster: { n: '부스터', d: 'HP 30 회복' },
  tune: { n: '풀튠 키트', d: 'HP 전체 회복' },
  fuel: { n: '고급 연료', d: 'HP 전체 회복 · 숨은 아이템' },
};
/* 상성 고리: 스포츠→머슬→오프로드→클래식→전동→스포츠 */
const TYPE_BEATS = { sport: 'muscle', muscle: 'offroad', offroad: 'classic', classic: 'ev', ev: 'sport' };

function typeMult(atkType, defType) {
  if (TYPE_BEATS[atkType] === defType) return 1.5;
  if (TYPE_BEATS[defType] === atkType) return 0.75;
  return 1;
}

/* ---------------- 기술 ---------------- */
const MOVES = {
  c1: { n: '크롬 범퍼',      t: 'classic', p: 45, a: 100 },
  c2: { n: '기화기 분사',    t: 'classic', p: 62, a: 95 },
  c3: { n: '엔진 오버홀',    t: 'classic', p: 0,  a: 100, e: 'heal' },
  c4: { n: '서스펜션 보강',  t: 'classic', p: 0,  a: 100, e: 'def+' },
  c5: { n: '수동 변속',      t: 'classic', p: 0,  a: 100, e: 'spd+' },
  c6: { n: '클래식 크루즈',  t: 'classic', p: 40, a: 100 },
  c7: { n: '크롬 트림 강타', t: 'classic', p: 72, a: 88 },

  s1: { n: '제로백 스퍼트',  t: 'sport', p: 45, a: 100 },
  s2: { n: '드리프트 슬래시', t: 'sport', p: 65, a: 95 },
  s3: { n: '터보 랩',        t: 'sport', p: 84, a: 85 },
  s4: { n: '에어로 다운포스', t: 'sport', p: 0,  a: 100, e: 'def+' },
  s5: { n: '리미터 컷',      t: 'sport', p: 70, a: 90 },
  s6: { n: 'VTEC 개방',      t: 'sport', p: 0,  a: 100, e: 'atk+' },
  s7: { n: '코너링 슬립',    t: 'sport', p: 55, a: 95 },

  m1: { n: 'V8 굉음',        t: 'muscle', p: 50, a: 100 },
  m2: { n: '번아웃',         t: 'muscle', p: 70, a: 95 },
  m3: { n: '직선 가속',      t: 'muscle', p: 88, a: 80 },
  m4: { n: '슈퍼차저',       t: 'muscle', p: 0,  a: 100, e: 'atk+' },
  m5: { n: '리어 스쿼트',    t: 'muscle', p: 58, a: 95 },

  o1: { n: '사륜 락크롤',    t: 'offroad', p: 45, a: 100 },
  o2: { n: '험로 돌파',      t: 'offroad', p: 66, a: 95 },
  o3: { n: '진흙 분사',      t: 'offroad', p: 54, a: 95 },
  o4: { n: '차체 보강',      t: 'offroad', p: 0,  a: 100, e: 'def+' },
  o5: { n: '록 슬라이드',    t: 'offroad', p: 78, a: 88 },

  e1: { n: '회생제동',       t: 'ev', p: 48, a: 100, drain: 0.5 },
  e2: { n: '인스턴트 토크',  t: 'ev', p: 66, a: 100 },
  e3: { n: '배터리 방전',    t: 'ev', p: 86, a: 85 },
  e4: { n: '오버클럭',       t: 'ev', p: 0,  a: 100, e: 'atk+' },
  e5: { n: '리젠 브레이크',  t: 'ev', p: 52, a: 100 },

  /* ----- 전설의 카 전용 기술 ----- */
  f40a: { n: '트윈터보 스풀',  t: 'classic', p: 58,  a: 100 },
  f40b: { n: '진홍의 강림',    t: 'classic', p: 96,  a: 88 },
  f40c: { n: '단조 크랭크 정비', t: 'classic', p: 0, a: 100, e: 'heal' },
  f40d: { n: '경량 차체 강화',  t: 'classic', p: 0,  a: 100, e: 'def+' },

  mclA: { n: '센트럴 시트 대시', t: 'sport', p: 62, a: 100 },
  mclB: { n: '골드 히트 실드',  t: 'sport', p: 94, a: 88 },
  mclC: { n: 'V12 리미터 해제', t: 'sport', p: 0,  a: 100, e: 'atk+' },
  mclD: { n: '에어로 브레이크', t: 'sport', p: 0,  a: 100, e: 'def+' },

  chiA: { n: '쿼드 터보 차지',  t: 'sport', p: 66, a: 100 },
  chiB: { n: 'C라인 슬립스트림', t: 'sport', p: 102, a: 84 },
  chiC: { n: 'W16 오버부스트',  t: 'sport', p: 0,  a: 100, e: 'atk+' },
  chiD: { n: '카본 모노코크',   t: 'sport', p: 0,  a: 100, e: 'def+' },
};

/* ---------------- 자동차 55종 (전설의 카 3종 별도) ----------------
   sp.sh  : 스프라이트 실루엣 (classic/box/sedan/hatch/wedge/roadster/truck/muscle/rally)
   sp.b   : 차체색, sp.a: 포인트색, sp.g: 유리색
   sp.wing: 리어윙 0~2, rack: 루프랙, spare: 스페어타이어, ride: 0(낮음)/1(높음)/2(매우높음)
   sp.lamp: 'round' | 'rect' | 'popup'
*/
const CARS = [
  { id: 'pony', name: '포니', maker: '현대', year: 1975, type: 'classic', grade: 'C', catch: 0.48,
    stats: { hp: 57, atk: 58, def: 58, spd: 55 }, moves: ['c1', 'c6', 'c2', 'c4'],
    spec: { power: '68마력', accel: '0-100 15.0초', weight: '900kg' },
    desc: '우리 손으로 만든 첫 고유모델. 1975년 토리노 모터쇼에서 둥근 3박스 세단으로 세계를 놀라게 했다.',
    sp: { sh: 'classic', b: '#9fb8c8', a: '#e6eef3', g: '#38505c', lamp: 'round', ride: 0 } },

  { id: 'galloper', name: '갤로퍼', maker: '현대', year: 1991, type: 'offroad', grade: 'C', catch: 0.42,
    stats: { hp: 69, atk: 64, def: 64, spd: 44 }, moves: ['o1', 'o3', 'o2', 'o4'],
    spec: { power: '105마력', accel: '0-100 14.2초', weight: '1,750kg' },
    desc: '국산 최초의 본격 4WD SUV. 사막과 험로를 가리지 않는 각진 차체로 90년대를 달궜다.',
    sp: { sh: 'box', b: '#cbd1c0', a: '#41613a', g: '#33423e', rack: 1, spare: 1, ride: 2, lamp: 'rect' } },

  { id: 'avanteN', name: '아반떼 N', maker: '현대', year: 2021, type: 'sport', grade: 'A', catch: 0.26,
    stats: { hp: 68, atk: 82, def: 62, spd: 75 }, moves: ['s1', 's2', 's3', 's4'],
    spec: { power: '280마력', accel: '0-100 5.3초', weight: '1,420kg' },
    desc: '현대 N의 첫 국산 고성능 세단. 2.0 터보와 전자식 LSD로 서킷을 집어삼킨다.',
    sp: { sh: 'sedan', b: '#2f6fd0', a: '#e8453c', g: '#1b2733', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'ioniq5N', name: '아이오닉 5 N', maker: '현대', year: 2023, type: 'ev', grade: 'A', catch: 0.20,
    stats: { hp: 73, atk: 92, def: 62, spd: 83 }, moves: ['e2', 'e3', 'e4', 'e1'],
    spec: { power: '650마력', accel: '0-100 3.4초', weight: '2,235kg' },
    desc: '부스트 모드 650마력 듀얼 모터. 전동화 시대의 N은 더 이상 조용하지 않다.',
    sp: { sh: 'hatch', b: '#3f7fbf', a: '#ff7a1a', g: '#1d2833', wing: 1, lamp: 'rect', ride: 0 } },

  /* ---------- 기아 ---------- */
  { id: 'pride', name: '프라이드', maker: '기아', year: 1987, type: 'classic', grade: 'C', catch: 0.50,
    stats: { hp: 54, atk: 56, def: 52, spd: 62 }, moves: ['c1', 'c6', 'c4', 'c2'],
    spec: { power: '68마력', accel: '0-100 14.8초', weight: '790kg' },
    desc: '1987년 등장한 소형 해치백. 가볍고 부지런한 몸으로 80년대 거리를 가득 채운 국민차.',
    sp: { sh: 'hatch', b: '#cf3f34', a: '#e8e2d8', g: '#3a2b28', lamp: 'rect', ride: 0 } },

  { id: 'stinger', name: '스팅어 GT', maker: '기아', year: 2017, type: 'sport', grade: 'A', catch: 0.24,
    stats: { hp: 72, atk: 83, def: 65, spd: 72 }, moves: ['s1', 's5', 's3', 's4'],
    spec: { power: '370마력', accel: '0-100 4.9초', weight: '1,850kg' },
    desc: '3.3 V6 트윈터보 370마력. 기아가 세운 후륜 GT의 정점, 패스트백 실루엣이 트레이드마크.',
    sp: { sh: 'sedan', b: '#4a4f57', a: '#c8102e', g: '#171b21', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'ev6gt', name: 'EV6 GT', maker: '기아', year: 2022, type: 'ev', grade: 'A', catch: 0.22,
    stats: { hp: 73, atk: 87, def: 64, spd: 81 }, moves: ['e2', 'e3', 'e1', 'e4'],
    spec: { power: '585마력', accel: '0-100 3.5초', weight: '2,160kg' },
    desc: 'E-GMP 위에 세운 585마력 크로스오버. 네온 옐로 포인트가 어두운 차체를 가른다.',
    sp: { sh: 'hatch', b: '#2f3a45', a: '#d8e04a', g: '#141b22', wing: 1, lamp: 'rect', ride: 0 } },

  /* ---------- 포드 ---------- */
  { id: 'modelt', name: '모델 T', maker: '포드', year: 1908, type: 'classic', grade: 'C', catch: 0.50,
    stats: { hp: 59, atk: 59, def: 64, spd: 38 }, moves: ['c1', 'c6', 'c4', 'c3'],
    spec: { power: '20마력', accel: '0-50 20초', weight: '540kg' },
    desc: '세계 최초의 대량생산 자동차. 높다란 캐빈과 황동 라디에이터가 20세기를 열었다.',
    sp: { sh: 'antique', b: '#4a4742', a: '#c99a2e', g: '#5a5244', lamp: 'round', ride: 2 } },

  { id: 'mustang', name: '머스탱 GT', maker: '포드', year: 2015, type: 'muscle', grade: 'A', catch: 0.24,
    stats: { hp: 73, atk: 88, def: 64, spd: 69 }, moves: ['m1', 'm2', 'm3', 'm4'],
    spec: { power: '450마력', accel: '0-100 4.5초', weight: '1,700kg' },
    desc: '5.0 V8 자연흡기의 대명사. 긴 보닛과 패스트백, 굵은 배기음이 트레이드마크다.',
    sp: { sh: 'muscle', b: '#1c3f6e', a: '#f2f2f2', g: '#101a26', stripe: 1, lamp: 'rect', ride: 0 } },

  { id: 'gt40', name: 'GT40', maker: '포드', year: 1968, type: 'sport', grade: 'S', catch: 0.13,
    stats: { hp: 72, atk: 102, def: 65, spd: 97 }, moves: ['s3', 's5', 's1', 's4'],
    spec: { power: '485마력', accel: '0-100 3.9초', weight: '1,050kg' },
    desc: '르망 24시를 네 번 연속 제패한 포드의 복수. 지면에 붙을 만큼 낮은 쐐기형 미드십.',
    sp: { sh: 'wedge', b: '#7fc9e8', a: '#e2762e', g: '#1a2b38', wing: 1, lamp: 'round', ride: 0 } },

  /* ---------- 도요타 ---------- */
  { id: 'ae86', name: 'AE86 트루에노', maker: '도요타', year: 1983, type: 'sport', grade: 'B', catch: 0.36,
    stats: { hp: 60, atk: 65, def: 57, spd: 73 }, moves: ['s1', 's2', 's7', 's5'],
    spec: { power: '130마력', accel: '0-100 8.7초', weight: '940kg' },
    desc: '경량 FR 해치백의 전설. 팝업 헤드라이트와 흑백 투톤, 산길의 두부 배달 DNA.',
    sp: { sh: 'hatch', b: '#f0f0f0', a: '#1b1b1b', g: '#2c343b', half: 1, lamp: 'popup', ride: 0 } },

  { id: 'supra', name: '수프라 MK4', maker: '도요타', year: 1993, type: 'sport', grade: 'B', catch: 0.30,
    stats: { hp: 65, atk: 81, def: 58, spd: 71 }, moves: ['s1', 's3', 's5', 's4'],
    spec: { power: '320마력', accel: '0-100 4.6초', weight: '1,510kg' },
    desc: '2JZ-GTE 트윈터보의 전설. 둥글고 매끈한 실루엣 뒤에 무한한 튜닝 잠재력이 숨어 있다.',
    sp: { sh: 'wedge', b: '#d94f2b', a: '#1b1b1b', g: '#241a14', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'landcruiser', name: '랜드크루저', maker: '도요타', year: 2021, type: 'offroad', grade: 'A', catch: 0.24,
    stats: { hp: 88, atk: 72, def: 85, spd: 45 }, moves: ['o1', 'o2', 'o4', 'o5'],
    spec: { power: '415마력', accel: '0-100 6.7초', weight: '2,560kg' },
    desc: '70년 넘게 사막을 건너온 오프로더의 왕. 어디서도 멈추지 않는 신뢰가 무기다.',
    sp: { sh: 'box', b: '#d9cbb0', a: '#8a7a5a', g: '#2c3a42', rack: 1, ride: 2, lamp: 'rect' } },

  /* ---------- 혼다 ---------- */
  { id: 'civic', name: '시빅 타입 R (EK9)', maker: '혼다', year: 1997, type: 'sport', grade: 'B', catch: 0.34,
    stats: { hp: 60, atk: 71, def: 55, spd: 72 }, moves: ['s6', 's1', 's7', 's2'],
    spec: { power: '185마력', accel: '0-100 6.7초', weight: '1,050kg' },
    desc: '챔피언십 화이트 3도어. 8,500rpm까지 비명을 지르는 B16B VTEC이 심장이다.',
    sp: { sh: 'hatch', b: '#f2f2f2', a: '#c8102e', g: '#2b3138', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 's2000', name: 'S2000', maker: '혼다', year: 1999, type: 'sport', grade: 'B', catch: 0.30,
    stats: { hp: 58, atk: 75, def: 51, spd: 81 }, moves: ['s6', 's2', 's7', 's5'],
    spec: { power: '250마력', accel: '0-100 5.5초', weight: '1,250kg' },
    desc: '9,000rpm까지 회전하는 F20C를 얹은 오픈 톱 로드스터. 50:50 배분의 완벽한 균형.',
    sp: { sh: 'roadster', b: '#d8dee6', a: '#c8102e', g: '#2b3138', lamp: 'rect', ride: 0 } },

  { id: 'nsx', name: 'NSX (NA1)', maker: '혼다', year: 1990, type: 'sport', grade: 'B', catch: 0.28,
    stats: { hp: 61, atk: 75, def: 61, spd: 75 }, moves: ['s6', 's1', 's2', 's4'],
    spec: { power: '274마력', accel: '0-100 5.5초', weight: '1,370kg' },
    desc: '세나가 개발에 참여한 첫 전 알루미늄 미드십. 매일 타도 되는 초차의 기준.',
    sp: { sh: 'wedge', b: '#c0392b', a: '#1b1b1b', g: '#1c2228', wing: 1, lamp: 'popup', ride: 0 } },

  /* ---------- 스텔란티스 ---------- */
  { id: 'giulia', name: '줄리아 QV', maker: '스텔란티스', year: 2016, type: 'sport', grade: 'A', catch: 0.22,
    stats: { hp: 68, atk: 85, def: 64, spd: 79 }, moves: ['s1', 's5', 's7', 's4'],
    spec: { power: '510마력', accel: '0-100 3.9초', weight: '1,524kg' },
    desc: '알파로메오가 다시 세운 세단. 페라리 유래 2.9 V6 트윈터보로 뉘르부르크링을 정복했다.',
    sp: { sh: 'sedan', b: '#8b1a2b', a: '#e8e2d8', g: '#241a1c', lamp: 'rect', ride: 0 } },

  { id: 'challenger', name: '챌린저 헬캣', maker: '스텔란티스', year: 2015, type: 'muscle', grade: 'A', catch: 0.20,
    stats: { hp: 81, atk: 97, def: 66, spd: 59 }, moves: ['m1', 'm3', 'm2', 'm4'],
    spec: { power: '717마력', accel: '0-100 3.7초', weight: '2,000kg' },
    desc: '6.2L 슈퍼차저 V8 717마력. 보닛 위 에어 인테이크가 내뿜는 굉음은 하나의 공연이다.',
    sp: { sh: 'muscle', b: '#5b3f8c', a: '#1b1b1b', g: '#1a1524', stripe: 2, lamp: 'rect', ride: 0 } },

  { id: 'abarth500', name: '피아트 500 아바스', maker: '스텔란티스', year: 2008, type: 'sport', grade: 'C', catch: 0.46,
    stats: { hp: 55, atk: 67, def: 53, spd: 70 }, moves: ['s1', 's2', 's7', 's6'],
    spec: { power: '160마력', accel: '0-100 7.4초', weight: '1,035kg' },
    desc: '작은 몸에 1.4 터보를 밀어 넣은 이탈리아산 복서. 코너에서 누구보다 빠르다.',
    sp: { sh: 'hatch', b: '#dfe3e6', a: '#c8102e', g: '#2b3138', lamp: 'round', ride: 0, small: 1 } },

  /* ---------- 아우디 ---------- */
  { id: 'quattro', name: '콰트로 S1', maker: '아우디', year: 1985, type: 'offroad', grade: 'B', catch: 0.28,
    stats: { hp: 63, atk: 77, def: 61, spd: 67 }, moves: ['o2', 'o5', 'o3', 'o4'],
    spec: { power: '476마력', accel: '0-100 3.1초', weight: '1,090kg' },
    desc: '그룹 B 랠리의 폭주머신. 하늘로 솟은 리어윙과 루프 라이트, 사륜이 지면을 움켜쥔다.',
    sp: { sh: 'rally', b: '#f2f2f2', a: '#c8102e', g: '#2b3138', wing: 2, rack: 1, ride: 1, lamp: 'rect' } },

  { id: 'rs6', name: 'RS6 아반트', maker: '아우디', year: 2020, type: 'sport', grade: 'A', catch: 0.20,
    stats: { hp: 75, atk: 88, def: 68, spd: 68 }, moves: ['s1', 's3', 's5', 's4'],
    spec: { power: '600마력', accel: '0-100 3.6초', weight: '2,075kg' },
    desc: '짐을 싣고도 슈퍼카를 앞서는 왜건. 4.0 V8 트윈터보와 콰트로의 조합은 반칙에 가깝다.',
    sp: { sh: 'sedan', b: '#4a5a6a', a: '#c8ccd0', g: '#1b2229', wagon: 1, lamp: 'rect', ride: 0 } },

  { id: 'r8', name: 'R8 V10', maker: '아우디', year: 2015, type: 'sport', grade: 'S', catch: 0.13,
    stats: { hp: 72, atk: 101, def: 70, spd: 91 }, moves: ['s3', 's5', 's1', 's4'],
    spec: { power: '610마력', accel: '0-100 3.2초', weight: '1,620kg' },
    desc: '5.2 V10 자연흡기를 등 뒤에 얹은 미드십. 검은 사이드 블레이드가 실루엣을 가른다.',
    sp: { sh: 'wedge', b: '#cfd3d6', a: '#1b1b1b', g: '#1a222a', wing: 1, lamp: 'rect', ride: 0 } },

  /* ---------- 포르쉐 ---------- */
  { id: 'p356', name: '356 스피드스터', maker: '포르쉐', year: 1955, type: 'classic', grade: 'C', catch: 0.42,
    stats: { hp: 54, atk: 59, def: 57, spd: 62 }, moves: ['c1', 'c6', 'c5', 'c3'],
    spec: { power: '70마력', accel: '0-100 13.0초', weight: '760kg' },
    desc: '포르쉐를 세상에 알린 작은 오픈카. 둥근 헤드램프와 낮은 앞코가 911의 시작점이다.',
    sp: { sh: 'roadster', b: '#ddd5c2', a: '#8a7a5a', g: '#3a4a52', lamp: 'round', ride: 0, small: 1 } },

  { id: '911rs', name: '911 카레라 RS', maker: '포르쉐', year: 1992, type: 'classic', grade: 'A', catch: 0.22,
    stats: { hp: 65, atk: 78, def: 65, spd: 77 }, moves: ['c1', 's1', 's5', 'c4'],
    spec: { power: '260마력', accel: '0-100 5.0초', weight: '1,230kg' },
    desc: '964 세대의 경량 RS. 사운드 데드닝도 에어컨도 없이 오직 달리기만 남긴 순수주의.',
    sp: { sh: 'sedan', b: '#c8102e', a: '#f2f2f2', g: '#22282e', wing: 1, fast: 1, lamp: 'round', ride: 0 } },

  { id: 'gt3rs', name: '911 GT3 RS', maker: '포르쉐', year: 2022, type: 'sport', grade: 'S', catch: 0.11,
    stats: { hp: 73, atk: 102, def: 69, spd: 98 }, moves: ['s3', 's5', 's1', 's4'],
    spec: { power: '525마력', accel: '0-100 3.2초', weight: '1,450kg' },
    desc: '4.0 자연흡기 9,000rpm과 거대한 리어윙. 서킷을 위해 태어난 공기역학의 결정체.',
    sp: { sh: 'sedan', b: '#e8ecf0', a: '#d81e2e', g: '#20262c', wing: 2, fast: 1, lamp: 'round', ride: 0 } },

  /* ---------- 람보르기니 ---------- */
  { id: 'miura', name: '미우라', maker: '람보르기니', year: 1966, type: 'classic', grade: 'S', catch: 0.14,
    stats: { hp: 76, atk: 91, def: 73, spd: 88 }, moves: ['c1', 'c7', 'c5', 'c4'],
    spec: { power: '350마력', accel: '0-100 6.7초', weight: '1,293kg' },
    desc: '미드십 슈퍼카의 원형. 3.9 V12를 등에 엎고 낮게 깔린 쐐기 실루엣으로 시대를 바꿨다.',
    sp: { sh: 'wedge', b: '#c8a63a', a: '#1b1b1b', g: '#2a2620', lamp: 'round', ride: 0 } },

  { id: 'countach', name: '쿤타치 LP400', maker: '람보르기니', year: 1974, type: 'sport', grade: 'S', catch: 0.12,
    stats: { hp: 76, atk: 98, def: 71, spd: 86 }, moves: ['s3', 'c7', 's1', 's4'],
    spec: { power: '375마력', accel: '0-100 5.6초', weight: '1,065kg' },
    desc: '벽에 붙은 포스터의 주인공. 갈매기 문과 각진 쐐기, 4.0 V12의 포효.',
    sp: { sh: 'wedge', b: '#d4a017', a: '#1b1b1b', g: '#241f14', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'svj', name: '아벤타도르 SVJ', maker: '람보르기니', year: 2018, type: 'sport', grade: 'S', catch: 0.10,
    stats: { hp: 76, atk: 107, def: 69, spd: 93 }, moves: ['s3', 'm1', 's5', 's4'],
    spec: { power: '770마력', accel: '0-100 2.8초', weight: '1,525kg' },
    desc: '6.5 V12 770마력. ALA 2.0 공기역학과 거대한 윙으로 코너를 꿰뚫는 황소.',
    sp: { sh: 'wedge', b: '#6fbf2f', a: '#1b1b1b', g: '#1b2414', wing: 2, lamp: 'rect', ride: 0 } },

  /* ---------- 벤츠 ---------- */
  { id: 'g300sl', name: '300SL 걸윙', maker: '벤츠', year: 1954, type: 'classic', grade: 'S', catch: 0.16,
    stats: { hp: 77, atk: 88, def: 80, spd: 80 }, moves: ['c1', 'c7', 'c3', 'c4'],
    spec: { power: '215마력', accel: '0-100 8.8초', weight: '1,295kg' },
    desc: '위로 열리는 갈매기 날개 문. 세계 최초의 직분사 3.0 엔진을 품은 1950년대의 우아함.',
    sp: { sh: 'classic', b: '#c3c9d0', a: '#e8e8e8', g: '#3a4a52', lamp: 'round', ride: 0, gull: 1 } },

  { id: 'g63', name: 'G63 AMG', maker: '벤츠', year: 2018, type: 'offroad', grade: 'A', catch: 0.24,
    stats: { hp: 84, atk: 88, def: 80, spd: 49 }, moves: ['o1', 'o5', 'o4', 'm1'],
    spec: { power: '585마력', accel: '0-100 4.5초', weight: '2,560kg' },
    desc: '40년째 같은 각진 차체. 4.0 V8 트윈터보를 넣은 채로 산을 오르는 장갑차.',
    sp: { sh: 'box', b: '#3c4046', a: '#c8ccd2', g: '#22262c', spare: 1, ride: 2, lamp: 'round' } },

  { id: 'amggt', name: 'AMG GT 블랙시리즈', maker: '벤츠', year: 2020, type: 'sport', grade: 'S', catch: 0.12,
    stats: { hp: 73, atk: 104, def: 69, spd: 93 }, moves: ['m3', 's3', 's5', 'm4'],
    spec: { power: '730마력', accel: '0-100 3.2초', weight: '1,615kg' },
    desc: '긴 보닛 뒤에 앉는 프론트미드십. 730마력의 괴물이 검은 차체에 숨어 있다.',
    sp: { sh: 'muscle', b: '#1b1b1b', a: '#d8d020', g: '#14161a', wing: 1, lamp: 'rect', ride: 0 } },

  /* ---------- 지프 ---------- */
  { id: 'willys', name: '윌리스 MB', maker: '지프', year: 1941, type: 'offroad', grade: 'C', catch: 0.44,
    stats: { hp: 62, atk: 64, def: 67, spd: 44 }, moves: ['o1', 'o3', 'o2', 'o4'],
    spec: { power: '60마력', accel: '0-60 20초', weight: '1,040kg' },
    desc: '2차대전을 달린 지프의 원형. 군용 카키와 납작한 그릴, 접이식 앞유리가 상징이다.',
    sp: { sh: 'truck', b: '#6b6a3a', a: '#4a4a28', g: '#3a3a28', spare: 1, ride: 2, lamp: 'round' } },

  { id: 'wrangler', name: '랭글러 루비콘', maker: '지프', year: 2018, type: 'offroad', grade: 'B', catch: 0.32,
    stats: { hp: 72, atk: 69, def: 71, spd: 50 }, moves: ['o1', 'o2', 'o5', 'o4'],
    spec: { power: '285마력', accel: '0-100 7.6초', weight: '2,150kg' },
    desc: '지프의 본질을 지킨 마지막 오프로더. 문을 떼고 지붕을 열면 어디든 길이 된다.',
    sp: { sh: 'truck', b: '#6b7278', a: '#1b1b1b', g: '#232a30', spare: 1, ride: 2, lamp: 'round' } },

  { id: 'trackhawk', name: '그랜드체로키 트랙호크', maker: '지프', year: 2018, type: 'muscle', grade: 'A', catch: 0.18,
    stats: { hp: 80, atk: 98, def: 67, spd: 63 }, moves: ['m1', 'm3', 'm2', 'm4'],
    spec: { power: '707마력', accel: '0-100 3.5초', weight: '2,415kg' },
    desc: 'SUV 몸에 헬캣의 6.2 슈퍼차저를 이식한 괴물. 2.4톤이 3.5초에 100km/h를 찍는다.',
    sp: { sh: 'box', b: '#b01324', a: '#1b1b1b', g: '#1a1e22', ride: 1, lamp: 'rect', wing: 0 } },

  /* ---------- 전설의 카 3종 ----------
     일반 풀숲에는 나오지 않는다. 맵의 숨은 특정 위치(legendSpots)에 심볼로 서 있고,
     말을 걸면 전용 연출과 함께 배틀이 시작된다. Lv는 고정.
  */
  { id: 'f40', name: 'F40', maker: '페라리', year: 1987, type: 'classic', grade: 'L', catch: 0.07,
    legend: true, lv: 32,
    stats: { hp: 80, atk: 108, def: 78, spd: 99 }, moves: ['f40a', 'f40b', 'f40c', 'f40d'],
    spec: { power: '478마력', accel: '0-100 4.1초', weight: '1,369kg' },
    desc: '엔초 페라리의 마지막 작품이자 창립 40주년 기념 모델. 튜브프레임에 Kevlar 차체, 등 뒤로 솟은 거대한 리어윙이 전설의 이름값을 한다.',
    lore: ['국도 풀숲, 아무도 다니지 않는 길 끝에서 진홍색 차체가 숨을 쉬고 있다.', '큰 리어윙이 바람을 가르자 풀숲이 한꺼번에 조용해졌다.'],
    sp: { sh: 'f40', b: '#c1121f', a: '#1b1b1b', g: '#1d0f12', wing: 2, lamp: 'popup', ride: 0, lg: 'f40' } },

  { id: 'mclarenf1', name: '맥라렌 F1', maker: '맥라렌', year: 1992, type: 'sport', grade: 'L', catch: 0.06,
    legend: true, lv: 37,
    stats: { hp: 83, atk: 111, def: 78, spd: 108 }, moves: ['mclA', 'mclB', 'mclC', 'mclD'],
    spec: { power: '627마력', accel: '0-100 3.2초', weight: '1,138kg' },
    desc: '운전석이 한가운데 있는 3인승 슈퍼카. BMW V12와 금박 엔진룸, 386km/h의 최고속도로 20년 넘게 왕좌를 지켰다.',
    lore: ['서킷의 숨은 피트 구역, 먼지 쌓인 차고 문이 스스로 열렸다.', '오렌지색 차체와 은색 하부가 어둠 속에서 천천히 드러난다.'] ,
    sp: { sh: 'mcl', b: '#e2762e', a: '#cfd3d6', g: '#20262c', wing: 1, lamp: 'rect', ride: 0, lg: 'mcl' } },

  { id: 'chiron', name: '부가티 시론', maker: '부가티', year: 2016, type: 'sport', grade: 'L', catch: 0.05,
    legend: true, lv: 40,
    stats: { hp: 87, atk: 116, def: 87, spd: 105 }, moves: ['chiA', 'chiB', 'chiC', 'chiD'],
    spec: { power: '1,500마력', accel: '0-100 2.4초', weight: '1,995kg' },
    desc: '8.0 W16 쿼드 터보 1,500마력. 투톤 블루 차체를 가로지르는 C라인 하나로 하이퍼카의 기준을 다시 그렸다.',
    lore: ['험로 깊은 곳, 바위 그늘에서 엔진음이 낮게 울린다.', '투톤 블루 차체의 C라인이 번뜩이자 흙먼지가 양옆으로 갈라졌다.'] ,
    sp: { sh: 'chi', b: '#1d4f9c', a: '#0d1b2e', g: '#141c28', wing: 1, lamp: 'rect', ride: 0, lg: 'chi' } },

  /* ---------- 해안 지구에서 만나는 새 자동차 12종 ---------- */
  { id: 'mx5', name: 'MX-5 (NA)', maker: '마쓰다', year: 1989, type: 'sport', grade: 'C', catch: 0.44,
    stats: { hp: 50, atk: 56, def: 50, spd: 66 }, moves: ['s7', 's1', 's2', 's6'],
    spec: { power: '120마력', accel: '0-100 8.5초', weight: '950kg' },
    desc: '작고 가벼운 로드스터. 지붕을 열고 바람을 맞으며 달리는 즐거움을 되살린 차.',
    sp: { sh: 'roadster', b: '#c8102e', a: '#1b1b1b', g: '#232a30', lamp: 'rect', ride: 0 } },

  { id: 'golfgti', name: '골프 GTI (Mk2)', maker: '폭스바겐', year: 1986, type: 'classic', grade: 'B', catch: 0.36,
    stats: { hp: 58, atk: 70, def: 60, spd: 70 }, moves: ['c1', 'c6', 'c5', 'c7'],
    spec: { power: '139마력', accel: '0-100 8.4초', weight: '930kg' },
    desc: '작은 해치백에 연료 분사와 단단한 서스펜션을 넣은 핫해치의 원조.',
    sp: { sh: 'hatch', b: '#d24a2c', a: '#1b1b1b', g: '#232a30', lamp: 'rect', ride: 0, stripe: 1 } },

  { id: 'lancerEvo', name: '란에보 에볼루션 VI', maker: '미쓰비시', year: 1999, type: 'offroad', grade: 'B', catch: 0.30,
    stats: { hp: 63, atk: 78, def: 64, spd: 66 }, moves: ['o2', 'o1', 'o5', 'o4'],
    spec: { power: '280마력', accel: '0-100 4.4초', weight: '1,360kg' },
    desc: '4G63 터보와 전자식 4WD. 랠리의 먼지를 먹고 자란 일본의 마법 소년.',
    sp: { sh: 'rally', b: '#d9dde2', a: '#c8102e', g: '#20262c', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'defender', name: '디펜더 90', maker: '랜드로버', year: 1990, type: 'offroad', grade: 'B', catch: 0.32,
    stats: { hp: 66, atk: 66, def: 72, spd: 54 }, moves: ['o1', 'o2', 'o4', 'o3'],
    spec: { power: '135마력', accel: '0-100 14.0초', weight: '1,700kg' },
    desc: '영국 군용차에서 출발한 각진 4WD. 흙길이 아니면 어색할 정도로 투박하고 강하다.',
    sp: { sh: 'box', b: '#7a8a5a', a: '#e8e6dc', g: '#232a30', rack: 1, ride: 2, lamp: 'round' } },

  { id: 'm3e30', name: 'M3 (E30)', maker: 'BMW', year: 1989, type: 'classic', grade: 'A', catch: 0.18,
    stats: { hp: 64, atk: 82, def: 64, spd: 78 }, moves: ['c7', 'c1', 'c4', 'c2'],
    spec: { power: '235마력', accel: '0-100 6.5초', weight: '1,200kg' },
    desc: 'DTM을 지배한 복서 테일의 전설. 레이스 규정 때문에 태어난 호몰로게이션 머신.',
    sp: { sh: 'classic', b: '#e8eaee', a: '#c8102e', g: '#222831', wing: 1, lamp: 'rect', ride: 0, stripe: 1 } },

  { id: 'impreza', name: '임프레자 22B STi', maker: '스바루', year: 1998, type: 'offroad', grade: 'A', catch: 0.16,
    stats: { hp: 68, atk: 84, def: 70, spd: 68 }, moves: ['o1', 'o2', 'o5', 'o4'],
    spec: { power: '280마력', accel: '0-100 4.5초', weight: '1,270kg' },
    desc: 'WRC 우승 기념 400대 한정. 와이드 펜더와 금색 휠이 상징인 랠리 레전드.',
    sp: { sh: 'rally', b: '#1f4fb0', a: '#e9c45c', g: '#1b2a3c', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'rx7', name: 'RX-7 (FD3S)', maker: '마쓰다', year: 1992, type: 'sport', grade: 'A', catch: 0.20,
    stats: { hp: 60, atk: 83, def: 60, spd: 82 }, moves: ['s1', 's7', 's2', 's3'],
    spec: { power: '255마력', accel: '0-100 5.3초', weight: '1,270kg' },
    desc: '1.3리터 로터리 트윈터보 13B. 작은 배기량으로 255마력을 뽑아낸 유려한 몸.',
    sp: { sh: 'wedge', b: '#f2c21a', a: '#1b1b1d', g: '#232a30', wing: 1, lamp: 'popup', ride: 0 } },

  { id: 'skyline', name: '스카이라인 GT-R (R34)', maker: '닛산', year: 1999, type: 'sport', grade: 'A', catch: 0.20,
    stats: { hp: 62, atk: 84, def: 64, spd: 78 }, moves: ['s2', 's5', 's1', 's6'],
    spec: { power: '280마력', accel: '0-100 4.9초', weight: '1,560kg' },
    desc: '직렬 6기통 트윈터보 RB26. 90년대 일본 스포츠카 황금기의 왕좌에 앉은 전설이다.',
    sp: { sh: 'sedan', b: '#5c7fb8', a: '#e8e6dc', g: '#1f2a36', wing: 2, lamp: 'rect', ride: 0 } },

  { id: 'models', name: '모델 S 플래드', maker: '테슬라', year: 2021, type: 'ev', grade: 'A', catch: 0.18,
    stats: { hp: 70, atk: 92, def: 66, spd: 78 }, moves: ['e2', 'e3', 'e4', 'e1'],
    spec: { power: '1,020마력', accel: '0-100 2.1초', weight: '2,162kg' },
    desc: '트라이모터로 1,000마력을 넘긴 전동 세단. 조용한데도 소름 돋게 빠르다.',
    sp: { sh: 'sedan', b: '#cfd3d8', a: '#1b1d22', g: '#1c2630', lamp: 'rect', ride: 0 } },

  { id: 'testarossa', name: '테스타로사', maker: '페라리', year: 1984, type: 'classic', grade: 'S', catch: 0.12,
    stats: { hp: 78, atk: 98, def: 72, spd: 88 }, moves: ['c7', 'c2', 'c3', 'c5'],
    spec: { power: '390마력', accel: '0-100 5.8초', weight: '1,506kg' },
    desc: '옆구리를 가로지른 긴 스트레이크와 플랫-12. 80년대를 풍미한 빨간 열풍.',
    sp: { sh: 'wedge', b: '#c8102e', a: '#1b1b1b', g: '#1f1a1c', lamp: 'popup', ride: 0 } },

  { id: 'diablo', name: '디아블로', maker: '람보르기니', year: 1990, type: 'sport', grade: 'S', catch: 0.11,
    stats: { hp: 78, atk: 100, def: 74, spd: 90 }, moves: ['s3', 's5', 's2', 's4'],
    spec: { power: '492마력', accel: '0-100 4.1초', weight: '1,576kg' },
    desc: '쿤타치의 뒤를 이은 V12 플래그십. 쐐기형 실루엣의 정점을 찍은 90년대 아이콘.',
    sp: { sh: 'wedge', b: '#f2c21a', a: '#1b1b1b', g: '#1f2228', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'lfA', name: 'LFA', maker: '렉서스', year: 2010, type: 'sport', grade: 'S', catch: 0.12,
    stats: { hp: 76, atk: 100, def: 72, spd: 90 }, moves: ['s1', 's3', 's5', 's4'],
    spec: { power: '560마력', accel: '0-100 3.7초', weight: '1,480kg' },
    desc: '4.8리터 V10의 섬세한 하울링. 도요타가 10년을 들여 만든 한정 슈퍼카.',
    sp: { sh: 'wedge', b: '#e8eaee', a: '#1b1b1b', g: '#212730', wing: 1, lamp: 'rect', ride: 0 } },

  /* ---------- 월드 그랑프리에서 만나는 새 자동차 12종 ---------- */
  { id: 'db5', name: 'DB5', maker: '애스턴 마틴', year: 1963, type: 'classic', grade: 'B', catch: 0.34,
    stats: { hp: 58, atk: 67, def: 58, spd: 72 }, moves: ['c1', 'c6', 'c5', 'c2'],
    spec: { power: '282마력', accel: '0-100 8.0초', weight: '1,465kg' },
    desc: '영국 스파이 영화의 대명사. 매끈한 알루미늄 차체 안에 숨겨진 장치들이 가득하다는 소문.',
    sp: { sh: 'classic', b: '#9aa4a0', a: '#1b1b1b', g: '#1e2428', lamp: 'round', ride: 0 } },

  { id: '2000gt', name: '2000GT', maker: '도요타', year: 1967, type: 'classic', grade: 'B', catch: 0.32,
    stats: { hp: 58, atk: 68, def: 58, spd: 72 }, moves: ['c6', 'c1', 'c5', 'c7'],
    spec: { power: '150마력', accel: '0-100 8.6초', weight: '1,120kg' },
    desc: '일본 최초의 슈퍼카라 불리는 아름다운 클래식. 낮은 보닛과 직렬 6기통의 고음이 매력이다.',
    sp: { sh: 'classic', b: '#f4f1e8', a: '#c84a2a', g: '#232a30', lamp: 'round', ride: 0 } },

  { id: '190e', name: '190E 2.5-16 에볼루션 II', maker: '벤츠', year: 1990, type: 'classic', grade: 'B', catch: 0.30,
    stats: { hp: 60, atk: 70, def: 64, spd: 68 }, moves: ['c7', 'c1', 'c4', 'c5'],
    spec: { power: '235마력', accel: '0-100 6.8초', weight: '1,340kg' },
    desc: 'DTM을 위해 만든 세단. 거대한 리어윙과 넓어진 펜더가 정통 독일 투어링카의 자태다.',
    sp: { sh: 'classic', b: '#2a2e34', a: '#d8dce0', g: '#1a1f24', wing: 2, lamp: 'rect', ride: 0 } },

  { id: 'viper', name: '바이퍼 GTS', maker: '닷지', year: 1996, type: 'muscle', grade: 'A', catch: 0.20,
    stats: { hp: 68, atk: 88, def: 62, spd: 70 }, moves: ['m1', 'm3', 'm2', 'm5'],
    spec: { power: '450마력', accel: '0-100 4.4초', weight: '1,560kg' },
    desc: '8.0리터 V10을 얹은 뱀처럼 낮은 머슬카. 전자 장치 없이 운전자의 손만 믿는다.',
    sp: { sh: 'wedge', b: '#1f4fb0', a: '#e8eef4', g: '#1a2230', stripe: 1, lamp: 'rect', ride: 0 } },

  { id: 'silvia', name: '실비아 스펙 R (S15)', maker: '닛산', year: 1999, type: 'sport', grade: 'B', catch: 0.32,
    stats: { hp: 58, atk: 72, def: 60, spd: 72 }, moves: ['s2', 's7', 's1', 's6'],
    spec: { power: '250마력', accel: '0-100 5.5초', weight: '1,240kg' },
    desc: '드리프트의 대명사. 가볍게 흐르는 리어와 SR20 터보가 산길을 좋아한다.',
    sp: { sh: 'muscle', b: '#e8ecf0', a: '#2a4a8a', g: '#20262c', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'gr86', name: 'GR86', maker: '도요타', year: 2021, type: 'sport', grade: 'B', catch: 0.32,
    stats: { hp: 58, atk: 72, def: 62, spd: 68 }, moves: ['s7', 's1', 's2', 's4'],
    spec: { power: '235마력', accel: '0-100 6.3초', weight: '1,270kg' },
    desc: '가볍고 균형 잡힌 후륜구동 쿠페. 큰 힘보다 운전하는 즐거움을 알려 주는 차.',
    sp: { sh: 'muscle', b: '#e85a2a', a: '#1b1b1b', g: '#222831', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'c8', name: '콜벳 C8 스팅레이', maker: '쉐보레', year: 2020, type: 'sport', grade: 'A', catch: 0.20,
    stats: { hp: 66, atk: 86, def: 66, spd: 76 }, moves: ['s1', 's2', 's4', 's3'],
    spec: { power: '495마력', accel: '0-100 3.0초', weight: '1,530kg' },
    desc: '60년 만에 엔진을 뒤로 옮긴 아메리칸 스포츠카. 가격을 생각하면 믿기지 않는 성능.',
    sp: { sh: 'wedge', b: '#f2c21a', a: '#1b1b1b', g: '#20242a', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'veyron', name: '베이론 16.4', maker: '부가티', year: 2005, type: 'sport', grade: 'S', catch: 0.10,
    stats: { hp: 82, atk: 100, def: 76, spd: 86 }, moves: ['s3', 's5', 's4', 's2'],
    spec: { power: '1,001마력', accel: '0-100 2.5초', weight: '1,888kg' },
    desc: 'W16 쿼드 터보로 1,000마력 시대를 연 차. 시속 400km로 달리기 위해 타이어부터 다시 만들었다.',
    sp: { sh: 'wedge', b: '#2a3a5a', a: '#1c2534', g: '#1a2029', half: 1, lamp: 'rect', ride: 0 } },

  { id: 'p918', name: '918 스파이더', maker: '포르쉐', year: 2013, type: 'sport', grade: 'S', catch: 0.12,
    stats: { hp: 76, atk: 96, def: 76, spd: 92 }, moves: ['s1', 's3', 's5', 's4'],
    spec: { power: '887마력', accel: '0-100 2.6초', weight: '1,674kg' },
    desc: 'V8 엔진에 두 개의 전기 모터를 더한 하이브리드 하이퍼카. 뉘르부르크링을 7분 벽 안에 넣었다.',
    sp: { sh: 'wedge', b: '#e8eef2', a: '#d0d8e0', g: '#1d2630', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'enzo', name: '엔초 페라리', maker: '페라리', year: 2002, type: 'sport', grade: 'S', catch: 0.10,
    stats: { hp: 78, atk: 98, def: 74, spd: 92 }, moves: ['s3', 's5', 's2', 's4'],
    spec: { power: '660마력', accel: '0-100 3.7초', weight: '1,365kg' },
    desc: 'F40의 뒤를 이은 V12 페라리의 정점. F1 기술과 카본 모노코크를 담은 창립 55주년 기념작.',
    sp: { sh: 'wedge', b: '#c8102e', a: '#1b1b1b', g: '#1a1416', wing: 1, lamp: 'rect', ride: 0 } },

  { id: 'fordgt', name: '포드 GT (2017)', maker: '포드', year: 2017, type: 'sport', grade: 'S', catch: 0.12,
    stats: { hp: 76, atk: 98, def: 72, spd: 92 }, moves: ['s2', 's5', 's1', 's4'],
    spec: { power: '647마력', accel: '0-100 2.9초', weight: '1,385kg' },
    desc: '르망 50주년 기념으로 돌아온 미드십 슈퍼카. 날렵한 비행기 같은 차체와 3.5 V6 트윈터보.',
    sp: { sh: 'wedge', b: '#2b6fd0', a: '#e8eef4', g: '#1b222c', wing: 1, stripe: 1, lamp: 'rect', ride: 0 } },

  { id: 'senna', name: '맥라렌 세나', maker: '맥라렌', year: 2018, type: 'sport', grade: 'S', catch: 0.11,
    stats: { hp: 78, atk: 100, def: 74, spd: 90 }, moves: ['s3', 's5', 's2', 's4'],
    spec: { power: '800마력', accel: '0-100 2.8초', weight: '1,198kg' },
    desc: 'F1 전설 아일턴 세나의 이름을 딴 트랙 전용 슈퍼카. 거대한 리어윙과 다운포스로 길을 붙잡는다.',
    sp: { sh: 'wedge', b: '#f26b1d', a: '#1b1b1b', g: '#202227', wing: 2, lamp: 'rect', ride: 0 } },
];

const CARS_BY_ID = {};
CARS.forEach((c, i) => { c.no = i + 1; CARS_BY_ID[c.id] = c; });
const DEX_TOTAL = CARS.length;
const LEGEND_IDS = CARS.filter(c => c.legend).map(c => c.id);
const LEGEND_COUNT = LEGEND_IDS.length;

/* ---------------- 트레이너 & 스토리 전투 ----------------
   badge: 획득 트로피 키 / boss: 긴장 BGM / again: 재대결 대사
*/
const TRAINERS = {
  rival1: {
    name: '라이벌 준', prize: 400,
    intro: ['야, 너도 차 받았어? 나도 방금 받았다!', '말로 하지 말고, 한 번 붙어 보자고!'],
    out: ['크윽… 내 차가…', '좋아, 인정한다. 첫 승부는 네가 가져가.'],
    again: ['또 붙을래? 이번엔 다를 걸.'],
    team: [{ byStarter: { pony: 'pride', mustang: 'pony', ae86: 'pride' }, lv: 5 }],
  },
  rival2: {
    name: '라이벌 준', prize: 1200,
    intro: ['왔구나. 트로피 하나 땄다며?', '나도 그동안 놀지 않았어. 이번엔 진짜다!'],
    out: ['또 졌네… 근데 이상하게 기분이 좋아.', '너랑 붙으면 내 차가 조금씩 빨라지는 것 같아.'],
    again: ['한 번 더? 좋아, 붙자!'],
    team: [
      { byStarter: { pony: 'challenger', mustang: 'giulia', ae86: 'civic' }, lv: 12 },
      { id: 'stinger', lv: 13 },
    ],
  },
  gang1: {
    name: '블랙피스톤 조무래기', prize: 500,
    intro: ['어이, 꼬마. 이 길은 우리가 쓴다.', '두목 명령이다. 옛날 차들의 ECU를 모조리 뽑아 와라!'],
    out: ['이런… 이건 우리 두목이 알면 난 끝장이야…', '이봐, 관장 광수한테 가 봐. 우리 얘기를 하고 있더라고.'],
    again: ['또야? 이젠 지쳤어…'],
    team: [{ id: 'pride', lv: 6 }, { id: 'civic', lv: 7 }],
  },
  gangAmbush: {
    name: '블랙피스톤 조무래기', prize: 1200,
    intro: ['피트 금고는 우리가 먼저 왔다!', '검은 차 두 대로 길을 막아 버려!'],
    out: ['금고는… 아직 안 열렸어…', '두목이 오면… 넌 끝이야…'],
    again: ['아직 안 끝났어!'],
    team: [{ id: 'avanteN', lv: 11 }, { id: 'stinger', lv: 12 }],
  },
  leaderRoute: {
    name: '국도 관장 광수', prize: 1200, badge: 'Route',
    intro: ['소문은 들었네. 조무래기를 쫓아냈다지.', '트로피는 실력 있는 자에게만 준다네. 준비됐나?'],
    out: ['좋은 주행이었네. 국도 트로피를 받게.', '다음은 서킷이야. 태훈이가 요즘 신경이 곤두서 있지.'],
    again: ['또 겨뤄 보겠나? 좋지.'],
    team: [{ id: 'pony', lv: 9 }, { id: 'ae86', lv: 10 }],
  },
  gangSpark: {
    name: '간부 스파크', prize: 1500,
    intro: ['서킷을 오염시키는 녀석이 어디에.', '맥라렌 F1의 ECU는 이미 내 금고에 있다. 이 트랙은 오늘부터 블랙피스톤 소유다!'],
    out: ['찌직… 내 회로가…', '두목은 챔피언 서킷에서 BP-ZERO를 완성할 거야… 막을 수 있다면 막아 봐.'],
    again: ['아직 회로가… 아직이다!'],
    team: [{ id: 'avanteN', lv: 13 }, { id: 's2000', lv: 14 }, { id: 'ioniq5N', lv: 15 }],
  },
  leaderCircuit: {
    name: '서킷 관장 태훈', prize: 2000, badge: 'Circuit',
    intro: ['입구를 치워 줘서 고맙다. 관중석이 조용해져서 속이 꽉 막혔거든.', '먼저 내 트로피를 가져가 봐. 나도 만만치 않아.'],
    out: ['서킷 트로피다. 트랙을 이해하는 주행이었어.', '다음은 험로야. 민수에게도 소식이 갔을 거야.'],
    again: ['트랙은 언제나 열려 있지. 다시 달려 볼까.'],
    team: [{ id: 'avanteN', lv: 16 }, { id: 'stinger', lv: 17 }, { id: 'nsx', lv: 18 }],
  },
  gangDoze: {
    name: '간부 불도저', prize: 1900,
    intro: ['험로를 돌아다니는 녀석이 바로 너냐.', '이 바위 아래 시론의 ECU는 내가 파낸다!'],
    out: ['우우… 엔진이… 꺼진다…', '두목은… 진짜 클래식을… 챔피언 서킷으로… 다 모았어…'],
    again: ['아직 흙이 남았다…'],
    team: [{ id: 'wrangler', lv: 20 }, { id: 'landcruiser', lv: 21 }],
  },
  leaderOffroad: {
    name: '험로 관장 민수', prize: 2400, badge: 'Offroad',
    intro: ['이 진흙밭을 지나온 것만으로도 인정이다.', '트로피를 걸고 붙자. 흙 묻는 건 미안해.'],
    out: ['험로 트로피다. 이제 세 개. 챔피언 서킷에 들어갈 자격이 생겼어.', '차신은 무패지만, 짐승이 아니야. 사람이야.'],
    again: ['흙길은 다시 와도 흙길이지. 좋아, 붙자.'],
    team: [{ id: 'galloper', lv: 22 }, { id: 'g63', lv: 23 }, { id: 'landcruiser', lv: 24 }],
  },
  bossPiston: {
    name: '두목 피스톤', prize: 3000, boss: true,
    intro: ['세 개의 트로피를 모아서 여기까지 왔군.', '세 대의 심장을 내게 넘겨라. 그럼 아무도 가본 적 없는 속도를 주지.'],
    out: ['…진짜로 멈추는군.', '좋다. 클래식차들을 돌려주겠다. 원하는 사람들 곁으로.'],
    again: ['아직 내 컬렉션이 그립나?'],
    team: [{ id: 'challenger', lv: 26 }, { id: 'amggt', lv: 27 }, { id: 'svj', lv: 29 }],
  },
  champ: {
    name: '챔피언 차신', prize: 6000, boss: true,
    intro: ['…드디어 왔군.', '네 개의 트로피를 모은 주행이었다. 이 서킷의 마지막 상대는 나다. 마지막 행운을 빈다.'],
    out: ['…완벽한 주행이었다.', '너는 이제 챔피언이다.'],
    again: ['챔피언 자리는 아직 따뜻하다. 다시 겨뤄 보겠나?'],
    team: [{ id: 'gt40', lv: 37 }, { id: 'amggt', lv: 38 }, { id: 'svj', lv: 40 }],
  },
  legendMaster: {
    name: '차박사', prize: 12000, boss: true,
    intro: ['마지막 주행일세. 세 대의 전설과 함께 나와 달려 주게.', 'F40, 맥라렌 F1, 시론 — 40년 동안 내가 지켜 온 심장들이네.'],
    out: ['…하하. 40년을 달려도 이런 주행은 처음이네.', '전설은 차고가 아니라, 달리는 사람 곁에 있는 거였어.'],
    again: ['또 달려 보겠나? 이번엔 내가 다를 걸세.'],
    team: [{ id: 'f40', lv: 38 }, { id: 'mclarenf1', lv: 40 }, { id: 'chiron', lv: 42 }],
  },

  /* ---------- CH.7 해안의 도전장 ---------- */
  leaderCoast: {
    name: '항구 관장 해랑', prize: 4200, badge: 'Coast',
    intro: ['바다가 부른 손님이구나. 국도·서킷·험로를 모두 이긴 주행이라지.', '이 항구의 바람은 빠른 차만 통과시켜. 내 해안 트로피를 걸고 붙어 보자.'],
    out: ['…바람을 읽는 주행이었어. 해안 트로피를 받아 가.', '이 부두엔 아직 네가 만나야 할 친구가 남아 있어.'],
    again: ['바람이 또 바뀌었네. 한 번 더 달려 볼까?'],
    team: [{ id: 'mx5', lv: 30 }, { id: 'rx7', lv: 32 }, { id: 'skyline', lv: 34 }],
  },
  rivalSea: {
    name: '라이벌 준', prize: 5200, boss: true,
    intro: ['…왔구나. 나도 이 바다까지 따라왔어.', '세 관장을 모두 이겼다며? 나는 여기서 바람을 이기려고 달렸어.', '마지막이야. 네가 제일 아끼는 자동차로 붙어 보자!'],
    out: ['…역시 강하네. 이번에도 내가 졌어.', '근데 이상하지? 지는 게 이렇게 시원한 건 처음이야.'],
    again: ['한 번 더? 좋아, 바람아 불어라!'],
    team: [{ id: 'impreza', lv: 35 }, { id: 'm3e30', lv: 36 }, { id: 'testarossa', lv: 38 }],
  },

  /* ---------- CH.8 월드 그랑프리 ---------- */
  gpMonaco: {
    name: '모나코 챔피언 샤를', prize: 6000,
    intro: ['아, 소문의 주행자. 해안의 마스터가 몬테카를로까지 왔군.', '이 거리는 1미터도 방심하면 벽이야. 관광객처럼 구경하다간 못 나가.'],
    out: ['…멋진 라인이다. 몬테카를로의 벽도 널 비켜 갔군.', '모나코 그랑프리 트로피를 받아 가.'],
    again: ['한 바퀴 더? 좋지. 이번엔 벽을 더 좁혀 볼까.'],
    team: [{ id: 'testarossa', lv: 42 }, { id: 'enzo', lv: 44 }, { id: 'diablo', lv: 45 }],
  },
  gpNurburg: {
    name: '뉘르부르크 챔피언 한스', prize: 6000,
    intro: ['여기가 그린 헬이야. 20km가 넘는 숲길, 코너는 수백 개지.', '이 길을 제대로 달린 사람은 평생 잊지 못하지.'],
    out: ['…해냈군. 숲이 자네 편을 들어줬어.', '뉘르부르크링 그랑프리 트로피를 받아 가게.'],
    again: ['또 달려 볼까? 안개는 내가 조금 걷어 두지.'],
    team: [{ id: 'm3e30', lv: 41 }, { id: '190e', lv: 42 }, { id: 'gt3rs', lv: 45 }],
  },
  gpTokyo: {
    name: '도쿄 챔피언 렌', prize: 6000,
    intro: ['시부야의 스크램블, 밤의 고속도로… 도쿄의 길은 빛으로 가득하지.', '그 빛을 읽는 자만이 여기서 앞설 수 있어.'],
    out: ['…빛을 다 읽었네. 네온이 널 따라온 것 같아.', '도쿄 그랑프리 트로피, 받아.'],
    again: ['한 번 더? 좋아, 밤의 질주를 시작하지.'],
    team: [{ id: 'silvia', lv: 41 }, { id: 'rx7', lv: 43 }, { id: 'skyline', lv: 45 }],
  },
  gpVegas: {
    name: '라스베이거스 챔피언 잭', prize: 6000,
    intro: ['웰컴 투 라스베이거스! 이 거리에선 베팅이 곧 엑셀이야.', '한 판에 걸겠어? 아니면 끝까지 버티겠어?'],
    out: ['…하, 전원을 다 걸었는데 나왔네.', '라스베이거스 그랑프리 트로피, 가져가!'],
    again: ['한 판 더? 좋아, 베팅은 언제나 환영이지.'],
    team: [{ id: 'viper', lv: 41 }, { id: 'c8', lv: 43 }, { id: 'fordgt', lv: 45 }],
  },
  gpWorld: {
    name: '세계 챔피언 슈마허', prize: 15000, boss: true,
    intro: ['트로피 네 개를 모두 모았다고? …대단한 주행이군.', '나는 일곱 번 세계 챔피언에 올랐다. 세계의 모든 트랙이 내 이름을 기억하지.', '마지막으로 묻겠다. 가장 완벽한 한 랩은 어디에서 나온다고 생각하나?'],
    out: ['…답은 매일의 완벽한 한 랩이 쌓여 만들어진다는 것이군. 나와는 달라도 좋다.', '네 개의 트로피, 그리고 나를 넘어선 주행 — 오늘부터 자네가 세계 챔피언이다.'],
    again: ['한 번 더? 좋다. 세계의 마지막 주행을 함께 하지.'],
    team: [{ id: 'enzo', lv: 47 }, { id: 'veyron', lv: 48 }, { id: 'chiron', lv: 50 }],
  },

  /* ---------- 전설의 카 시험 (히든 에피소드 보스) ---------- */
  trialF40: {
    name: 'F40의 그림자', prize: 2000, boss: true,
    intro: ['…안개가 붉게 물들었다.', '전설을 좇는 자여, 그 이름에 걸맞은 주행인지 보여라.'],
    out: ['…좋다. 붉은 유령이 길을 열었다.'],
    again: ['…또 왔나.'],
    team: [{ id: '911rs', lv: 28 }, { id: 'miura', lv: 29 }],
  },
  trialMclaren: {
    name: '피트의 유령', prize: 2600, boss: true,
    intro: ['3번 피트의 불이 하나둘 켜진다.', '20년 전 기록을 깨러 온 자여 — 먼저 나를 넘어라.'],
    out: ['…기록이 갱신됐군. 저 문 너머에서 기다리고 있다.'],
    again: ['…또 달려 보겠나.'],
    team: [{ id: 'gt40', lv: 35 }, { id: 'countach', lv: 36 }],
  },
  trialChiron: {
    name: '블랙피스톤 잔당대장', prize: 3500, boss: true,
    intro: ['큭, 이 푸른 차는 우리가 먼저 찾았다!', '두목님의 야망을 위해 — 이 트랙을 열어 줄 수 없다!'],
    out: ['…두목님, 죄송합니다… 잔당은 여기서 물러나겠습니다.'],
    again: ['…아직 포기하지 않았다!'],
    team: [{ id: 'challenger', lv: 38 }, { id: 'fordgt', lv: 40 }, { id: 'senna', lv: 42 }],
  },
};

const BADGE_NAMES = { Route: '국도 트로피', Circuit: '서킷 트로피', Offroad: '험로 트로피', Coast: '해안 트로피' };
