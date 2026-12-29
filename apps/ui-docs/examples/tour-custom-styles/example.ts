import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Tour: Tailwind CSS",
  summary: "A note with a border instead of a shadow, square corners and bars instead of dots.",
  tags: ["tour", "button"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#start" },
    { expect: ["[data-slot=tour-title]", "Play"] },
    { key: "ArrowRight" },
    { expect: ["[data-slot=tour-next]", "Done"] },
    { key: "Escape" },
    { absent: "[data-tour]" },
  ],
});
