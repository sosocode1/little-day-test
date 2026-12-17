import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// package.json 의 version (예: 1.1.0) 을 읽어 게임 안 '현재 버전'으로 쓴다
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'));

// 게임이 올라가는 주소의 폴더 이름
// - 기본값 '/mvp/' : 기존 서버(keylil.com/mvp/)용, npm run build / deploy:mvp 에서 사용
// - GitHub Pages 자동 배포 때는 워크플로가 BASE_PATH=/little-day-test/ 를 넣어 준다
export default defineConfig({
  base: process.env.BASE_PATH || '/mvp/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
});
