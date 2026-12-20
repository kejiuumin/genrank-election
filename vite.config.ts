import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// GitHub Pages(/저장소이름/ 아래)에서도 그대로 열리도록 상대 경로로 빌드
export default defineConfig({
  base: './',
  plugins: [react()],
});
