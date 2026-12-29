import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MicSelector: Settings",
  summary: "The parts laid out on the page: picker, level and advice without opening the list.",
  tags: ["mic-selector", "card"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { name: ["#mic [role='meter']", "Input level"] },
    { click: "#mic [data-slot='mic-selector-trigger']" },
    { click: "[data-slot='mic-selector-popover'] [role='option']:nth-of-type(3)" },
    { expect: ["#saved", "AirPods Pro"] },
  ],
});
