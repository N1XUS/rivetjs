import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SceneButton: Your own state",
  summary: "Without createScenes: say whether it is on, and what each device does.",
  tags: ["scene-button"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#leave", "aria-pressed", "false"] },
    { click: "#leave" },
    { attr: ["#leave", "aria-pressed", "true"] },
    { attr: ["#leave i:nth-of-type(5)", "data-state", "done"] },
    { click: "#leave" },
    { attr: ["#leave", "aria-pressed", "false"] },
  ],
});
