import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MicSelector: Custom Item",
  summary: "A battery level on one row, an own icon on another. The other rows are ours.",
  tags: ["mic-selector"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#mic [data-slot='mic-selector-trigger']" },
    { expect: ["[role='option'][data-key='airpods']", "82 %"] },
    { click: "[role='option'][data-key='airpods']" },
    { expect: ["#mic [data-slot='mic-selector-trigger']", "AirPods Pro"] },
  ],
});
