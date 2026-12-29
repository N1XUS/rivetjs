import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MicSelector: Variants",
  summary: "split for call bars, select for forms, icon for tight toolbars.",
  tags: ["mic-selector"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#select [data-slot='mic-selector-trigger']", "aria-label", "Microphone: AirPods Pro"] },
    { click: "#icon [data-slot='mic-selector-trigger']" },
    { attr: ["#icon", "data-open", "true"] },
  ],
});
