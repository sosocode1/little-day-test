// 시안 A 수정판: 같은 배치 + 집 디자인 2안(houseV2) + 진한 색 팔레트(vividPalette)
import { createConceptA } from './villageConcepts.js';
import { createHouseV2, createShopV2 } from './houseV2.js';
import { applyVividPalette } from './vividPalette.js';

export const A2_SHOPS = [
  { a: -58, name: '카페', style: 'cottage', wall: 0xf6e2c4, roof: 0x4fae6a, door: 0x2f7d4a, stripe: [0x4fae6a, 0xfff6e6] },
  { a: -27, name: '잡화점', style: 'tall', wall: 0xffe0cf, roof: 0xe8604c, door: 0xb8452f, stripe: [0xe8604c, 0xfff6e6] },
  { a: 27, name: '꽃집', style: 'cottage', wall: 0xfff3c4, roof: 0xb46fd6, door: 0x7a4fb0, stripe: [0xb46fd6, 0xfff6e6] },
  { a: 58, name: '우체국', style: 'tall', wall: 0xe4f0fb, roof: 0x3a7fc7, door: 0x2a5f99, stripe: [0x3a7fc7, 0xfff6e6] },
];

export const A2_HOMES = [
  { wall: 0xfff1dc, roof: 0xff6f8e, door: 0x4aa3c9, isPlayerHouse: true, mail: 0xff6f8e }, // 플레이어 집
  { wall: 0xffd3a8, roof: 0x3f8fd1, door: 0x2f6f9f, style: 'tall', mail: 0x3f8fd1 }, // 주민 집 1
  { wall: 0xfff0a8, roof: 0x9a6bd1, door: 0x7a4fb0, mail: 0x9a6bd1 }, // 주민 집 2
];

export function createConceptA2() {
  const res = createConceptA({ makeHouse: createHouseV2, makeShop: createShopV2, shops: A2_SHOPS, homes: A2_HOMES });
  applyVividPalette(res.group);
  return res;
}
