import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "NumberField: Pull the Label",
  summary: "The label is pulled sideways to try numbers out: one step for every three pixels.",
  tags: ["number-field"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ drag: ["[data-slot='label']", "#radius-preview"] }, { attr: ["#radius-preview", "data-changed", "true"] }],
});
