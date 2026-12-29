import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Tour: Steps That Ask",
  summary: "The first step has a field, the second goes on by itself once a colour is chosen. A press beside the note does nothing.",
  tags: ["tour", "input"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#start" },
    { focused: "#name" },
    { fill: ["#name", "Cabin week"] },
    { key: "ArrowLeft" },
    { expect: ["[data-slot=tour-title]", "Name the list"] },
    { click: "[data-slot=tour-next]" },
    { click: "#green" },
    { absent: "[data-tour]" },
    { expect: ["#title", "Cabin week"] },
    { focused: "#start" },
  ],
});
