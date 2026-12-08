// 마을 시안 보기 화면: 주소 뒤에 ?c=A&v=overview 처럼 붙이면 해당 시안/시점으로 열린다.
// 마우스 드래그 = 회전, 휠 = 확대 (OrbitControls)
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createEnvironment } from '../../src/world/environment.js';
import { createVillage } from '../../src/world/village.js';
import { createNPC } from '../../src/character/npc.js';
import { createPlayer } from '../../src/character/player.js';
import { createConceptA, createConceptB, createConceptC } from './villageConcepts.js';

const INFO = {
  current: ['지금 마을', '넓은 잔디 위에 집 3채가 멀리 떨어져 있고, 둘레는 생울타리 + 숲'],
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

let scene, env, current;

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
    current = { A: createConceptA, B: createConceptB, C: createConceptC }[conceptId]();
    scene.add(current.group);
    // 크기 비교용 주민 2명 (광장)
    const [px, pz] = current.plaza;
    const r = createNPC('rabbit', px - 3.4, pz + 2.2, 0.5);
    const f = createNPC('fox', px + 3.4, pz + 2.2, -0.5);
    scene.add(r.root, f.root);
  }
  const [sx, sz] = current.startPos;
  const player = createPlayer('female', new THREE.Vector3(sx, 0, sz));
  player.position.set(sx, conceptId === 'B' ? 0.1 : 0, sz);
  player.rotation.y = Math.PI;
  scene.add(player);
  env.update(new THREE.Vector3(0, 0, 0));

  document.getElementById('title').innerHTML = `<b>${INFO[conceptId][0]}</b><br>${INFO[conceptId][1]}`;
  setView(viewId);
  document.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('on', b.dataset.c === conceptId));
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
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
window.__ready = true;
