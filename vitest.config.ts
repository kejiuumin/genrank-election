import { defineConfig } from 'vitest/config';

// 단위 테스트만 (브라우저 시나리오는 e2e/ 에서 Playwright로)
export default defineConfig({ test: { include: ['tests/**/*.test.ts'] } });
