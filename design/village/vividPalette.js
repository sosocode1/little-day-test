// "덜 파스텔, 더 또렷한" 색 팔레트 (시안 A 수정판용)
// 왼쪽 = 지금 게임/시안에 쓰는 색, 오른쪽 = 바꿀 색.
// 시안 화면에서는 만들어진 물체의 색을 이 표대로 바꿔 끼워서 미리 본다.
// 게임에 적용할 때는 각 파일의 같은 색 코드를 오른쪽 값으로 바꾸면 된다(파일 위치는 주석).
import * as THREE from 'three';

export const VIVID = {
  // --- 땅 / 길 (terrain.js, paths.js, villageProps.js) ---
  0xcdeebf: 0x9fd46e, // 마을 잔디
  0xb5dba9: 0x86c45e, // 바깥 잔디
  0xf0dfc4: 0xeac48c, // 흙길
  0xf3e4cc: 0xf0d3a4, // 광장 바닥
  0xe9d4b6: 0xd9ae78, // 광장 무늬 / 테두리 돌
  0xdcc6a6: 0xc99a62, // 광장 테두리 돌(진한 쪽)
  0xf7e6c4: 0xf3d08e, // 모래사장
  0x9fd9ec: 0x4fb8dc, // 바다
  0xb9e7ef: 0x86d6e8, // 얕은 바다
  // --- 나무 / 꽃 (plants.js) ---
  0x9fd8a0: 0x5fb35a, // 둥근 나무 큰 잎 / 덤불
  0xb4e3a8: 0x7cc65f, // 둥근 나무 작은 잎
  0xa8dcae: 0x58a85e, // 숲 잎
  0xbfe8b0: 0x8fd16a, // 숲 잎(밝은 쪽)
  0x8fcfa5: 0x3f9465, // 전나무 아래
  0x9ad7ae: 0x4aa36f, // 전나무 가운데
  0xa8e0ba: 0x5cb27a, // 전나무 위
  0xffc5d8: 0xff95b8, // 벚나무 큰 잎
  0xffb3cc: 0xff7fa8, // 벚나무 작은 잎
  0xb98b6a: 0x92603e, // 나무 줄기
  0xa5d99b: 0x6fbf5a, // 꽃밭 흙더미(풀)
  0xffb3c8: 0xff6f91, // 꽃: 분홍
  0xffe08a: 0xffc531, // 꽃: 노랑
  0xc9b3ff: 0xa07cf0, // 꽃: 보라
  0xffa8a8: 0xff6a5c, // 꽃: 빨강
  0xa8d8ff: 0x5fb0f0, // 꽃: 파랑
  0x8fcf96: 0x4f9a4a, // 화분 잎
  // --- 소품 (props.js, villageProps.js) ---
  0xffc2d4: 0xff7f9f, // 아치 / 가로등 갓 (분홍)
  0xbfe3d0: 0x6fc79a, // 아치 현판 / 표지판
  0xd9c7b3: 0x7a6658, // 가로등 기둥
  0xf6ecdd: 0xe6d8c3, // 분수 돌
  0xbfe4f2: 0x5cc0e6, // 분수 물
  0xe3c29f: 0xc98d5a, // 벤치 / 노점 나무
  0xd9b48c: 0xb27a4c, // 벤치 다리 / 나무 기둥
  0x9fd2f0: 0x4aa8e0, // 노점 차양 (파랑)
  0xffc2a8: 0xff8a5c, // 노점 차양 (주황)
  0xbfe3f0: 0x7cc3e6, // 안내소 벽
  0x7fb6d9: 0x3a7fc7, // 안내소 지붕
  0xffb7a8: 0xe8604c, // 게시판 지붕
  0xde8b6a: 0xc8643e, // 화분
};

const KEYS = Object.keys(VIVID).map(Number);
// 인스턴스 색은 저장 과정에서 1~2 정도 값이 흔들릴 수 있어서 가장 가까운 색을 찾는다
function remap(color) {
  const hex = color.getHex();
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  for (const k of KEYS) {
    if (Math.abs(((k >> 16) & 255) - r) <= 3 && Math.abs(((k >> 8) & 255) - g) <= 3 && Math.abs((k & 255) - b) <= 3) {
      color.setHex(VIVID[k]);
      return;
    }
  }
}

// 그룹 안의 모든 재질과 인스턴스 색을 팔레트대로 바꾼다 (재질은 복제해서 원본은 건드리지 않음)
export function applyVividPalette(root) {
  const done = new Map();
  const tmp = new THREE.Color();
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material && o.material.color && o.name !== 'window-glass') {
      if (!done.has(o.material)) {
        const m = o.material.clone();
        remap(m.color);
        done.set(o.material, m);
      }
      o.material = done.get(o.material);
    }
    if (o.isInstancedMesh && o.instanceColor) {
      for (let i = 0; i < o.count; i++) {
        o.getColorAt(i, tmp);
        remap(tmp);
        o.setColorAt(i, tmp);
      }
      o.instanceColor.needsUpdate = true;
    }
  });
}
