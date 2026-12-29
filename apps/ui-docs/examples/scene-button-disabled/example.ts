import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SceneButton: Disabled",
  summary: "While somebody works on the wiring no scene can be started.",
  tags: ["scene-button"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#party", "disabled", ""] }, { click: "#done" }, { click: "#party" }, { attr: ["#party", "aria-pressed", "true"] }],
});
