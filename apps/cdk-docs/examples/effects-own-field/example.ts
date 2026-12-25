import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Effects: your own field",
  summary: "A field returns the strength of one cell. This one sends rings out from the middle, like a radar.",
  tags: ["cdk", "effects", "canvas"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#radar", "data-look", "dither"] }, { matches: "#radar canvas" }],
});
