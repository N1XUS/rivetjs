import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PullToRefresh: Orders",
  summary: "New orders slide in on top. Every row can be swiped too, and a button in the header loads the same list.",
  tags: ["pull-to-refresh", "swipe-actions", "animated-number", "chip", "toast"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#order-31 .swipe-actions__content", 0, 150] },
    { attr: ["#orders", "data-refreshing", ""] },
    { expect: ["#orders li", "Mara Lindqvist"] },
    { attr: ["#orders", "data-refreshing", null] },
    { swipe: ["#order-31 .swipe-actions__content", -300, 0] },
    { absent: "#order-31" },
    { expect: ["[data-slot='toast-region']", "Order 31 is ready"] },
    { click: "#orders-load" },
    { attr: ["#orders", "data-refreshing", ""] },
    { expect: ["#orders li", "Felix Brandt"] },
    { attr: ["#orders", "data-refreshing", null] },
    { expect: ["#orders-count", "5"] },
  ],
});
