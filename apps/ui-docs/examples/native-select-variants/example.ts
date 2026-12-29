import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "NativeSelect: Variants",
  summary: "primary (white with a shadow) and secondary (grey, no shadow), each fixed on every ground.",
  tags: ["native-select"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: ".native-select--primary" }, { matches: ".native-select--secondary" }],
});
