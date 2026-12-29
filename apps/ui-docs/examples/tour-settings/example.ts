import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Tour: A long page",
  summary: "What is out of sight is scrolled into view first. A step whose control is not on the page is left out.",
  tags: ["tour", "switch", "chip"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#news" },
    { expect: ["[data-slot=tour-title]", "Quiet hours"] },
    { click: "[data-slot=tour-next]" },
    { expect: ["[data-slot=tour-title]", "Weekly letter"] },
    { click: "[data-slot=tour-back]" },
    { focused: "[data-slot=tour-next]" },
    { click: "[data-slot=tour-next]" },
    { click: "[data-slot=tour-next]" },
    { absent: "[data-tour]" },
    { expect: ["#seen", "All seen"] },
  ],
});
