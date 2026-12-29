import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EffortSlider: Own levels",
  summary: "Your own steps with their words, colours and a different last one.",
  tags: ["effort-slider"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["input[type=range]", "End"] }, { expect: ["p.text-muted:last-child", "print"] }],
});
