import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MicSelector: Tailwind CSS",
  summary: "Another shape for the control, the list and its rows.",
  tags: ["mic-selector"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#mic [data-slot='mic-selector-trigger']" },
    { click: "[role='option'][data-key='yeti']" },
    { expect: ["#mic [data-slot='mic-selector-trigger']", "Yeti Nano"] },
  ],
});
