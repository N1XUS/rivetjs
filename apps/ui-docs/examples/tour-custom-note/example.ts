import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Tour: Your Own Note",
  summary: "The note is laid out anew: a counter instead of dots, a way to skip, and one large button.",
  tags: ["tour", "button"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#start" },
    { expect: ["#count", "1 of 3"] },
    { focused: "[data-slot=tour-next]" },
    { click: "[data-slot=tour-next]" },
    { expect: ["#count", "2 of 3"] },
    { expect: ["#seen", "2 of 3 seen"] },
    { click: "#skip" },
    { absent: "[data-tour]" },
    { focused: "#start" },
  ],
});
