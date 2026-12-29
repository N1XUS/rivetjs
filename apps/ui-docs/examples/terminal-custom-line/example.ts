import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Terminal: Custom Line",
  summary: "Each line gets its number. The window, its bound and its motion stay.",
  tags: ["terminal"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-number]", "1"] }, { matches: "[data-number]" }],
});
