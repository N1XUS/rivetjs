import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Controlled",
  summary: "The app holds which commit is open and which merged branches are folded.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 470, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "button:has-text('Unfold photos')" },
    { matches: "[data-branches-row='4be82d1']" },
    { click: "button:has-text('Close the commit')" },
    { attr: ["[data-branches-row='d41f8a2']", "data-open", null] },
  ],
});
