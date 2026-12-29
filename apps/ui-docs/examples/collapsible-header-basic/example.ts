import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CollapsibleHeader: Usage",
  summary: "A list in a panel. The large title becomes the title of the bar.",
  tags: ["collapsible-header"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#notes li:nth-child(3)", 0, -120] },
    { attr: ["[data-slot='collapsible-header']", "data-folded", ""] },
    { press: ["#notes", "Home"] },
    { attr: ["[data-slot='collapsible-header']", "data-folded", null] },
  ],
});
