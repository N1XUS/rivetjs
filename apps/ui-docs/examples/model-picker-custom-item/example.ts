import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ModelPicker: Custom row",
  summary: "Your own content in the button and in every row.",
  tags: ["model-picker", "chip"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ click: ".model-picker__trigger" }, { click: "[role=option]:nth-child(2)" }, { expect: [".model-picker__trigger", "Answered by Deep"] }],
});
