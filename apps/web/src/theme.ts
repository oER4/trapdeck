// Mantine のテーマ。色の実体は styles/tokens.css（Tailwind の @theme、oklch）だけが持つ。
// ここでは var(--color-*) の参照を渡すだけで、色の値は書かない。
import { createTheme, type CSSVariablesResolver, type MantineColorsTuple } from "@mantine/core";

// shade 0 → --color-{name}-50、1〜9 → -100〜-900
const ref = (name: string) =>
  Array.from(
    { length: 10 },
    (_, i) => `var(--color-${name}-${i === 0 ? 50 : i * 100})`,
  ) as unknown as MantineColorsTuple;

export const theme = createTheme({
  colors: {
    brand: ref("brand"),
    neutral: ref("neutral"),
    danger: ref("danger"),
    warning: ref("warning"),
    info: ref("info"),
  },
  primaryColor: "brand",
  // Mantine の既定は cursor: default。押せる部品（Button / ActionIcon / Checkbox など）でポインターにする
  cursorType: "pointer",
  primaryShade: { light: 4, dark: 5 }, // ブランド色そのもの（#33C9AB 相当）が shade 4
  autoContrast: false, // var() 参照では輝度計算ができないため。ブランド色の上の文字は濃色を明示する

  fontFamily: '"M PLUS 1", "Hiragino Sans", "Noto Sans JP", system-ui, sans-serif',
  fontFamilyMonospace: '"M PLUS 1 Code", ui-monospace, SFMono-Regular, Menlo, monospace',

  // Figma: body/lg, body/md, body/sm, body/xs
  lineHeights: { xs: "1.7", sm: "1.75", md: "1.8", lg: "1.8", xl: "1.8" },

  headings: {
    fontFamily: '"M PLUS 1", "Hiragino Sans", "Noto Sans JP", system-ui, sans-serif',
    fontWeight: "700",
    sizes: {
      // Figma: heading/h1〜h6。Mantine 既定の 1.3〜1.5 は漢字が詰まるため一段広げている
      h1: { fontSize: "2.125rem", lineHeight: "1.4" },
      h2: { fontSize: "1.625rem", lineHeight: "1.45" },
      h3: { fontSize: "1.375rem", lineHeight: "1.5" },
      h4: { fontSize: "1.125rem", lineHeight: "1.55" },
      h5: { fontSize: "1rem", lineHeight: "1.6" },
      h6: { fontSize: "0.875rem", lineHeight: "1.6" },
    },
  },
});

// Mantine の組み込み部品が使う地・文字・境界線を、Semantic トークンに向ける。
// Semantic 側がモードで切り替わるので、light と dark には同じ参照を入れる。
const semanticVars = {
  "--mantine-color-body": "var(--surface-base)",
  "--mantine-color-text": "var(--text-primary)",
  "--mantine-color-dimmed": "var(--text-muted)",
  "--mantine-color-placeholder": "var(--text-muted)",
  "--mantine-color-default-border": "var(--border-default)",
  "--mantine-color-error": "var(--feedback-danger)",
};

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: semanticVars,
  dark: semanticVars,
});
