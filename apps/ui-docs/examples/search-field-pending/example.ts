import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SearchField: Searching",
  summary: "Type a stop: the glass turns into a ring while the answer is on its way, and the text can still be changed.",
  tags: ["search-field"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["input", "riv"] },
    { attr: ["[data-slot=search-field]", "data-pending", "true"] },
    { expect: ["#stops", "Riva"] },
    { click: "[data-slot=search-field-clear-button]" },
    { matches: "[data-slot=search-field][data-empty]" },
  ],
});
