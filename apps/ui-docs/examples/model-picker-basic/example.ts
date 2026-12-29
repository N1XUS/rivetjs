import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ModelPicker: Usage",
  summary: "Model, effort and big tasks behind one button. On the last level the edge of the composer lights up.",
  tags: ["model-picker", "effort-slider", "prompt-input", "border-beam"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: ".model-picker__trigger" },
    { matches: ".model-picker__popover" },
    { click: "[role=option]:nth-child(3)" },
    { expect: [".model-picker__name", "Deep"] },
  ],
});
