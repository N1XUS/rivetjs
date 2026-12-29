import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SceneButton: One does not answer",
  summary: "The reading lamp is unplugged the first time. The scene is on without it, the line says who is missing, and Try again asks only that one.",
  tags: ["scene-button", "device"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#night" },
    { expect: ["#status [role='status']", "Reading lamp didn’t answer"] },
    { attr: ["#night i:nth-of-type(3)", "data-state", "unanswered"] },
    { attr: ["#night", "aria-pressed", "true"] },
    { click: "#status button" },
    { expect: ["#status [role='status']", "Good night is on"] },
    { attr: ["#night i:nth-of-type(3)", "data-state", "done"] },
  ],
});
