import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Tour: Other Languages",
  summary: "A shop in Hebrew: the note reads from right to left, and the left arrow key goes on.",
  tags: ["tour", "button"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#start" },
    { expect: ["[data-slot=tour-next]", "הבא"] },
    { key: "ArrowLeft" },
    { expect: ["[data-slot=tour-title]", "הסל"] },
    { expect: ["[data-slot=tour-next]", "סיום"] },
    { click: "[aria-label='סגירת הסיור']" },
    { absent: "[data-tour]" },
  ],
});
