import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ModelPicker: Models only",
  summary: "A picker without effort: pass null as levels.",
  tags: ["model-picker"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [{ click: ".model-picker__trigger" }, { click: "[role=option]:nth-child(2)" }, { expect: [".model-picker__name", "Talk"] }],
});
