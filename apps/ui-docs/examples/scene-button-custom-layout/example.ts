import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SceneButton: Custom layout",
  summary: "A picture beside the name, and a number in place of the dots.",
  tags: ["scene-button", "device"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#movie" }, { expect: ["#movie", "3 of 3"] }, { attr: ["#movie", "aria-pressed", "true"] }],
});
