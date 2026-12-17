import { defineConfig } from 'vite';

// 게임이 올라가는 주소의 폴더 이름
// - 기본값 '/mvp/' : 기존 서버(keylil.com/mvp/)용, npm run build / deploy:mvp 에서 사용
// - GitHub Pages 자동 배포 때는 워크플로가 BASE_PATH=/little-day-test/ 를 넣어 준다
export default defineConfig({
  base: process.env.BASE_PATH || '/mvp/',
});
