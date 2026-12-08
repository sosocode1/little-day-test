// 시안 A 3차: 같은 배치 + 동글동글 집(houseRound) + 진한 색 + 높은 가로등·가랜드
import { createConceptA } from './villageConcepts.js';
import { createRoundHouse, createRoundShop } from './houseRound.js';
import { applyVividPalette } from './vividPalette.js';
import { A2_HOMES } from './conceptA2.js';
import { createTallLamp, TALL_LAMP_HOOK_Y, createRoundGate } from './villageProps.js';

export const A3_SHOPS = [
  { a: -58, name: '카페', icon: 'cup', wall: 0xf6e2c4, roof: 0x4fae6a, door: 0x2f7d4a, stripe: [0x4fae6a, 0xfff6e6] },
  { a: -27, name: '잡화점', icon: 'basket', style: 'tall', wall: 0xffe0cf, roof: 0xe8604c, door: 0xb8452f, stripe: [0xe8604c, 0xfff6e6] },
  { a: 27, name: '꽃집', icon: 'flower', wall: 0xfff3c4, roof: 0xb46fd6, door: 0x7a4fb0, stripe: [0xb46fd6, 0xfff6e6] },
  { a: 58, name: '우체국', icon: 'letter', style: 'tall', wall: 0xe4f0fb, roof: 0x3a7fc7, door: 0x2a5f99, stripe: [0x3a7fc7, 0xfff6e6] },
];

export function createConceptA3() {
  const res = createConceptA({
    makeHouse: createRoundHouse,
    makeShop: createRoundShop,
    shops: A3_SHOPS,
    homes: A2_HOMES,
    lampScale: 1.35,
    tallBunting: true,
  });
  applyVividPalette(res.group);
  return res;
}

// A 4차: 깃발 기둥 없이 키 큰 둥근 가로등에 가랜드를 바로 건다
export function createConceptA4() {
  const res = createConceptA({
    makeHouse: createRoundHouse,
    makeShop: createRoundShop,
    shops: A3_SHOPS,
    homes: A2_HOMES,
    makeLamp: createTallLamp,
    lampBuntingY: TALL_LAMP_HOOK_Y,
  });
  applyVividPalette(res.group);
  return res;
}

// 둥근 집 지붕 꼭대기 장식 공 높이 (houseRound.js 치수 기준)
export const roundPeakY = (o) => (o.style === 'tall' ? 0.32 + 4.0 - 0.35 + 2.0 + 0.1 : 0.32 + 2.6 - 0.35 + 2.2 + 0.1);

// A 5차: 광장을 탁 트이게. 광장 가로등·깃발 기둥 없음, 큰길 가로등 2쌍(원래 크기), 가랜드는 지붕 꼭대기끼리
export function createConceptA5({ gateTop = 'arch', gateTopper = 'mushroom', iconBadges = false, signStyle = 'pole' } = {}) {
  const res = createConceptA({
    makeHouse: createRoundHouse,
    makeShop: createRoundShop,
    shops: A3_SHOPS.map((s) => ({ ...s, signStyle })),
    homes: A2_HOMES,
    plazaLamps: false,
    roadLampZ: [12, 20],
    roadPlanterZ: [16],
    roofPeakY: roundPeakY,
    makeGate: () => createRoundGate({ top: gateTop, topper: gateTopper }),
    iconBadges,
  });
  applyVividPalette(res.group);
  return res;
}

export const createConceptA5g1 = () => createConceptA5({ gateTop: 'garland' });
export const createConceptA5g2 = () => createConceptA5({ gateTop: 'beam' });
export const createConceptA5g3 = () => createConceptA5({ gateTop: 'knots' });
export const createConceptA5g4 = () => createConceptA5({ gateTop: 'knots', gateTopper: 'flower' });
export const createConceptA6 = () => createConceptA5({ gateTop: 'knots', gateTopper: 'flower', iconBadges: true });

// A 7차: 가게 간판을 땅 막대 대신 건물에 붙이기 (안 1 박공 / 안 2 차양 엠블럼 / 안 3 옆벽 팔)
export const createConceptA7s1 = () => createConceptA5({ gateTop: 'knots', gateTopper: 'flower', iconBadges: true, signStyle: 'gable' });
export const createConceptA7s2 = () => createConceptA5({ gateTop: 'knots', gateTopper: 'flower', iconBadges: true, signStyle: 'awning' });
export const createConceptA7s3 = () => createConceptA5({ gateTop: 'knots', gateTopper: 'flower', iconBadges: true, signStyle: 'bracket' });
