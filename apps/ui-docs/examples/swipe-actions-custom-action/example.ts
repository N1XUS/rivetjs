import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeActions: Custom Action",
  summary: "An action that is a link, and a button in the row that opens the actions.",
  tags: ["swipe-actions"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[aria-label='Call Nora Berg']", "href", "tel:+4520123456"] },
    { click: "#nora-more" },
    { attr: ["#nora", "data-open", "end"] },
    { attr: ["#nora-more", "aria-expanded", "true"] },
    { click: "#nora-more" },
    { attr: ["#nora", "data-open", null] },
  ],
});
