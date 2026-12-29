import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MicSelector: Custom Layout",
  summary: "Mute after the picker, a short label, and a help link when the browser refuses.",
  tags: ["mic-selector"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#mic [data-slot='mic-selector-trigger']" }, { expect: ["[data-slot='mic-selector-status']", "How to allow it"] }],
});
