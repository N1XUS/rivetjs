import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CameraTile: No answer",
  summary: "The last picture stays, pale. Try again asks the camera; the second time it answers.",
  tags: ["camera-tile", "error", "retry"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#yard", "data-unanswered", "true"] },
    { expect: ["#yard [data-camera-tag]", "No answer since 2:52"] },
    { click: "#yard .camera-tile__retry" },
    { expect: ["#yard [data-camera-tag]", "Asking again"] },
    { expect: ["#yard [data-camera-tag]", "Still no answer"] },
    { click: "#retry-hint" },
    { attr: ["#yard", "data-unanswered", null] },
    { expect: ["#yard [data-camera-tag]", "Live"] },
    { click: "#yard [data-camera-cover]" },
    { attr: ["#yard [data-camera-cover]", "data-state", "unanswered"] },
    { attr: ["#yard", "data-covered", null] },
  ],
});
