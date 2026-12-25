import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DotMatrix: Usage",
  summary: "Put DotMatrix inside any box. A mound of dots breathes over its lower part, behind the content.",
  tags: ["dot-matrix", "card"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#memo .dot-matrix canvas" }, { attr: ["#memo .dot-matrix", "data-look", "dither"] }],
});
