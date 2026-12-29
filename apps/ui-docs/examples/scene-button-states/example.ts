import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SceneButton: States",
  summary: "At rest, running, on, and on without one device that did not answer.",
  tags: ["scene-button"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#rest", "aria-pressed", "false"] },
    { attr: ["#running i:nth-of-type(2)", "data-state", "asked"] },
    { attr: ["#on", "aria-pressed", "true"] },
    { attr: ["#off", "disabled", ""] },
  ],
});
