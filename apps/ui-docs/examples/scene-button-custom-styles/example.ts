import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SceneButton: Custom styles",
  summary: "A round, dark tile with larger dots: classes on the button and its parts.",
  tags: ["scene-button"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#sauna" }, { attr: ["#sauna", "aria-pressed", "true"] }],
});
