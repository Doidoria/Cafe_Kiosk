import { defineConfig } from "vitest/config";

// 보안 규칙 테스트는 Firestore 에뮬레이터가 필요하다: npm run test:rules
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/rules/**/*.test.ts"],
    testTimeout: 20_000,
    fileParallelism: false,
  },
});
