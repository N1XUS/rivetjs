import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ComboBox: Multiple Selection",
  summary: 'ComboBox demo "Multiple Selection".',
  tags: ["combo-box"],
  status: "experimental",
  frame: { height: 380 },
  show: ["src/routes/index.tsx"],
  test: [{ click: ".combo-box__trigger" }, { click: "[role=option]" }, { expect: ["[data-fold-tag]", "Aardvark"] }, { expect: ["[data-fold-number]", "+1"] }],
});
