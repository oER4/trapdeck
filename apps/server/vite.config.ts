import { defineConfig } from "vite-plus";
import { testEnv } from "./test/env.ts";

// サーバーのテスト（vp test）。DB と S3 を共有するので、ファイルは1つずつ順に実行する
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    env: testEnv,
    globalSetup: ["./test/global-setup.ts"],
    setupFiles: ["./test/setup.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
