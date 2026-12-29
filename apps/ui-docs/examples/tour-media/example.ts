import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Tour: A Picture, a Link, a Checkbox",
  summary: "What a step needs besides its words: a picture, a link, and a way to say that once is enough.",
  tags: ["tour", "checkbox", "link"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#start" },
    { expect: ["[data-slot=tour-title]", "One album for all"] },
    { matches: "[data-slot=tour-content] img" },
    { click: "[data-slot=tour-next]" },
    { expect: ["[data-slot=tour-content]", "Who can see it"] },
    { click: "[data-slot=tour-next]" },
    { click: "[data-slot=tour-content] [data-slot=checkbox-content]" },
    { click: "[data-slot=tour-next]" },
    { absent: "[data-tour]" },
    { expect: ["#said", "Will not be shown again"] },
  ],
});
