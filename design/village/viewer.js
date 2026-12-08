// 마을 시안 보기 화면: 주소 뒤에 ?c=A&v=overview 처럼 붙이면 해당 시안/시점으로 열린다.
// 마우스 드래그 = 회전, 휠 = 확대 (OrbitControls)
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createEnvironment } from '../../src/world/environment.js';
import { createVillage } from '../../src/world/village.js';
import { createNPC } from '../../src/character/npc.js';
import { createPlayer } from '../../src/character/player.js';
import { createConceptA, createConceptB, createConceptC } from './villageConcepts.js';
import { createConceptA2 } from './conceptA2.js';
import { createFantasySky } from './fantasySky.js';
import { FOUNTAINS } from './fountainConcepts.js';
import { createConceptA3, createConceptA4, createConceptA5, createConceptA5g1, createConceptA5g2, createConceptA5g3, createConceptA5g4, createConceptA6, createConceptA7s1, createConceptA7s2, createConceptA7s3 } from './conceptA3.js';

const INFO = {
  current: ['지금 마을', '넓은 잔디 위에 집 3채가 멀리 떨어져 있고, 둘레는 생울타리 + 숲'],
  A2: ['A 수정판. 새 집 디자인 + 진한 색', '박공지붕·나무 기둥·돌 기단·문 차양으로 집을 다듬고, 파스텔을 줄여 색을 또렷하게. 조명도 그림자가 더 보이게 조정'],
  A3: ['A 3차. 동글동글 집', '모서리가 둥근 몸통, 빵처럼 부푼 지붕, 둥근 창과 문, 매달린 그림 간판. 가로등을 키우고 가랜드는 높은 깃발 기둥에'],
  A4: ['A 4차. 키 큰 둥근 가로등', '깃발 기둥 없이, 버섯 모자 가로등(높이 약 4.8)의 고리에 가랜드를 바로 건다'],
  A5: ['A 5차. 탁 트인 광장', '광장 가로등·깃발 기둥을 빼고, 가랜드는 집과 가게 지붕 꼭대기끼리 휙휙 연결'],
  A5g1: ['게이트 안 1. 꽃줄', '버섯 모자 기둥 사이에 늘어진 꽃 덩굴 줄 + 가운데 매달린 배 엠블럼'],
  A5g2: ['게이트 안 2. 알약 빔', '버섯 모자 위를 잇는 통통한 둥근 빔 + 꽃 + 매달린 배 엠블럼'],
  A5g3: ['게이트 안 3. 마디 게이트', '기둥과 같은 통통한 마디 구슬 가로대 + 가운데 버섯 모자'],
  A5g4: ['게이트 안 4. 마디 + 꽃', '마디 게이트, 버섯 모자 대신 꼭대기에 분홍 꽃'],
  A6: ['A 6차. 그림 간판', '의뢰 게시판·입도 안내소의 한글 글자 판을 동그란 그림 간판으로'],
  A7s1: ['간판 안 1. 지붕 박공 간판', '다락 창 자리에 큰 동그란 그림 간판'],
  A7s2: ['간판 안 2. 차양 엠블럼', '문 위 차양 가운데에 동그란 그림 간판'],
  A7s3: ['간판 안 3. 옆벽 팔 간판', '옆벽에서 나온 나무 팔에 매달린 간판 (땅 막대 없음)'],
  A: ['A. 아늑한 광장 상점가', '가게 4채가 광장을 반원으로 감싸고, 노점·가랜드·의뢰 게시판으로 "마을 중심"을 만든다'],
  B: ['B. 항구 거리 마을', '배에서 내리면 바닷가에 집과 가게가 한 줄로 늘어선 항구. 등대가 보이는 섬 마을'],
  C: ['C. 개울과 오솔길 정원 마을', '구불구불한 길, 개울 위 아치 다리, 울타리 마당이 있는 조용한 동네'],
};

const params = new URLSearchParams(location.search);
let conceptId = params.get('c') || 'A';
let viewId = params.get('v') || 'overview';
// ?clean=1 이면 버튼과 설명을 숨긴다 (캡처용)
if (params.get('clean') === '1') document.body.classList.add('clean');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 300);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

let scene, env, current, sky = null, fountain = null;
const fountainId = Number(params.get('f') || 0); // 1~3 = 분수 시안
const skyVariant = Number(params.get('sky') || 0); // 0 = 하늘 시안 끔, 1 / 2 = 판타지 하늘 안
const skyTime = params.get('t') || 'day';

function build() {
  scene = new THREE.Scene();
  env = createEnvironment(scene);
  env.sun.shadow.camera.left = env.sun.shadow.camera.bottom = -40;
  env.sun.shadow.camera.right = env.sun.shadow.camera.top = 40;
  env.sun.shadow.camera.far = 120;
  env.sun.shadow.camera.updateProjectionMatrix();
  scene.fog.near = 70;
  scene.fog.far = 160;

  if (conceptId === 'current') {
    const v = createVillage();
    scene.add(v.group);
    current = { startPos: [0, 13], plaza: [0, 0] };
  } else {
    current = { A: createConceptA, A2: createConceptA2, A3: createConceptA3, A4: createConceptA4, A5: createConceptA5, A5g1: createConceptA5g1, A5g2: createConceptA5g2, A5g3: createConceptA5g3, A5g4: createConceptA5g4, A6: createConceptA6, A7s1: createConceptA7s1, A7s2: createConceptA7s2, A7s3: createConceptA7s3, B: createConceptB, C: createConceptC }[conceptId]();
    scene.add(current.group);
    // 크기 비교용 주민 2명 (광장)
    const [px, pz] = current.plaza;
    const r = createNPC('rabbit', px - 3.4, pz + 2.2, 0.5);
    const f = createNPC('fox', px + 3.4, pz + 2.2, -0.5);
    scene.add(r.root, f.root);
  }
  if (['A2', 'A3', 'A4', 'A5', 'A5g1', 'A5g2', 'A5g3', 'A5g4', 'A6', 'A7s1', 'A7s2', 'A7s3'].includes(conceptId)) vividLighting();
  fountain = null;
  if (fountainId && FOUNTAINS[fountainId]) {
    // 기존 분수를 찾아 같은 자리에 시안 분수로 바꿔 끼운다
    let old = null;
    current.group.traverse((o) => { if (!old && o.name === 'fountain') old = o; });
    fountain = FOUNTAINS[fountainId]();
    if (old) { fountain.position.copy(old.position); old.parent.add(fountain); old.parent.remove(old); }
    else scene.add(fountain);
  }
  sky = null;
  if (skyVariant) {
    sky = createFantasySky(scene, { preset: skyTime, variant: skyVariant });
    if (skyTime !== 'day') {
      // 저녁·밤: 가로등과 창문 불 켜기 (미리보기용)
      scene.traverse((o) => {
        if (o.name === 'lamp-light') o.intensity = 2.2;
        if (o.name === 'lamp-bulb') o.material.emissiveIntensity = 1.4;
        if (o.name === 'window-glass') { o.material = o.material.clone(); o.material.emissive.set(0xffc86b); o.material.emissiveIntensity = skyTime === 'night' ? 0.9 : 0.5; }
      });
    }
  }
  const [sx, sz] = current.startPos;
  const player = createPlayer('female', new THREE.Vector3(sx, 0, sz));
  player.position.set(sx, conceptId === 'B' ? 0.1 : 0, sz);
  player.rotation.y = Math.PI;
  if (viewId === 'game') player.position.set(0, 0, 11.5);
  if (viewId === 'gate') player.position.set(0, 0, 25.6);
  if (viewId === 'gatefront') player.position.set(0.4, 0.12, 30);
  if (viewId === 'lamp') player.position.set(-3.0, 0, 5.4); // 가랜드 밑에 세워 키 비교
  scene.add(player);
  env.update(new THREE.Vector3(0, 0, 0));

  document.getElementById('title').innerHTML = `<b>${INFO[conceptId][0]}</b><br>${INFO[conceptId][1]}`;
  setView(viewId);
  document.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('on', b.dataset.c === conceptId));
}

// 진한 색 시안용 조명: 은은한 전체 빛(반구광)을 줄이고 햇빛을 키워 그림자와 입체감을 살린다
function vividLighting() {
  scene.traverse((o) => {
    if (o.isHemisphereLight) { o.intensity = 1.05; o.groundColor.set(0xe9d8c8); }
  });
  env.sun.intensity = 1.9;
  env.sun.shadow.intensity = 0.6;
  scene.background.set(0xcfeaf7);
  scene.fog.color.set(0xcfeaf7);
}

function setView(v) {
  viewId = v;
  const [sx, sz] = current.startPos;
  const [px, pz] = current.plaza;
  if (v === 'overview') {
    camera.position.set(24, 36, 48);
    controls.target.set(0, 0, 2);
  } else if (v === 'arrive') {
    // 부두에서 마을 쪽을 바라보는 게임 카메라 비슷한 시점
    camera.position.set(sx, 5.2, sz + 9);
    controls.target.set(sx, 1.5, sz - 8);
  } else if (v === 'shops') {
    // 광장 북쪽 가게들 정면 (플레이어 눈높이에 가깝게)
    camera.position.set(0, 3.2, 5.5);
    controls.target.set(0, 2.2, -8);
  } else if (v === 'shopclose') {
    // 잡화점 가까이 (간판·차양 확인)
    camera.position.set(-2.2, 2.6, -4.6);
    controls.target.set(-5.4, 2.2, -10.6);
  } else if (v === 'shopmid') {
    // 잡화점 + 옆 가게가 지붕까지 다 보이게 (조금 비스듬히, 게임 카메라 높이)
    camera.position.set(-0.6, 3.4, -1.2);
    controls.target.set(-5.6, 3.0, -10.8);
  } else if (v === 'skyview') {
    // 광장 쪽 하늘이 넓게 보이게 (게임 카메라보다 살짝 위를 봄)
    camera.position.set(0, 2.6, 15);
    controls.target.set(0, 7.5, -10);
  } else if (v === 'board') {
    camera.position.set(1.6, 2.4, 10.6);
    controls.target.set(3.2, 1.7, 5.8);
  } else if (v === 'booth') {
    camera.position.set(2.4, 2.2, 30.2);
    controls.target.set(4.6, 1.5, 25.7);
  } else if (v === 'gatefront') {
    // 배에서 내리며 게이트 전체를 볼 때
    camera.position.set(-2.2, 3.0, 36);
    controls.target.set(0, 3.0, 24.5);
  } else if (v === 'gate') {
    // 부두에서 입구 게이트를 지나갈 때 (게임 카메라 높이)
    camera.position.set(0, 3.4, 31.5);
    controls.target.set(0, 1.8, 19);
  } else if (v === 'game') {
    // 게임 카메라와 비슷한 높이·거리 (큰길에서 광장을 볼 때)
    camera.position.set(0, 3.6, 16.5);
    controls.target.set(0, 1.6, 6);
  } else if (v === 'lamp') {
    // 광장 가로등 + 가랜드 가까이 (캐릭터 높이 비교)
    camera.position.set(-1.5, 2.6, 11.5);
    controls.target.set(-3.2, 2.6, 3.5);
  } else if (v === 'fountain') {
    // 광장 분수 가까이 (게임 카메라 높이 비슷하게)
    camera.position.set(1.2, 3.0, 6.2);
    controls.target.set(0, 1.2, 0);
  } else if (v === 'fountainside') {
    camera.position.set(4.6, 2.2, 3.2);
    controls.target.set(0, 1.1, 0);
  } else if (v === 'house') {
    // 시안 A 의 플레이어 집과 옆 주민 집 가까이
    camera.position.set(-3.5, 4.2, 15.5);
    controls.target.set(-12, 2.2, 9.5);
  } else {
    camera.position.set(px + 9, 9, pz + 15);
    controls.target.set(px, 1, pz - 2);
  }
  controls.update();
  document.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === viewId));
}

document.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { conceptId = b.dataset.c; build(); }));
document.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => setView(b.dataset.v)));
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

build();
renderer.setAnimationLoop((t) => {
  controls.update();
  if (sky) sky.update(t / 1000 + 3);
  if (fountain) fountain.userData.update(t / 1000);
  renderer.render(scene, camera);
});
window.__ready = true;
