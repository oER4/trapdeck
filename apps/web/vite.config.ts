import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { FileSystemIconLoader } from "unplugin-icons/loaders";
import Icons from "unplugin-icons/vite";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig({
  lint: {
    plugins: ["react", "typescript", "oxc"],
    rules: {
      "react/rules-of-hooks": "error",
      "react/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
        },
      ],
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
  },
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: "serve",
  },
  plugins: lazyPlugins(() => [
    react(),
    tailwindcss(),
    Icons({
      compiler: "jsx",
      jsx: "react",
      // 自前のアイコン（サービスのロゴなど）。`~icons/trapdeck/<ファイル名>` で読み込む。
      // 色は使う側の text-* で決められるよう、塗りを currentColor にする
      customCollections: {
        trapdeck: FileSystemIconLoader("./src/assets/icons", (svg) =>
          svg.replace(/^<svg /, '<svg fill="currentColor" '),
        ),
      },
    }),
    viteStaticCopy({
      targets: [
        { src: "node_modules/pdfjs-dist/cmaps/*", dest: "cmaps", rename: { stripBase: true } },
        {
          src: "node_modules/pdfjs-dist/standard_fonts/*",
          dest: "standard_fonts",
          rename: { stripBase: true },
        },
      ],
    }),
  ]),
  server: {
    proxy: { "/api": "http://localhost:8787" },
  },
});
