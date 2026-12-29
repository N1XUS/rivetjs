import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RulerSlider: Disabled",
  summary: "The value can be read, but not changed.",
  tags: ["ruler-slider"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-slot='ruler-slider']", "data-disabled", "true"] }, { matches: "input[type=range]:disabled" }],
});
