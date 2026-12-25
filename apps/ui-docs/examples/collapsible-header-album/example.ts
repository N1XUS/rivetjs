import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CollapsibleHeader: Cover",
  summary: "The page of an album. The picture folds into the bar, rows can be swiped into the queue.",
  tags: ["collapsible-header", "swipe-actions"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["li:nth-child(4)", 0, -300] },
    { attr: ["[data-slot='collapsible-header']", "data-folded", ""] },
    { swipe: ["li:nth-child(7) .swipe-actions__content", -260, 0] },
    { expect: ["[role=status]", "The long beach"] },
    { click: "[aria-label='Like']" },
    { attr: ["[aria-label='Like']", "aria-pressed", "true"] },
  ],
});
