import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderTracker: Six stops, days",
  summary: "A parcel from abroad, opened in the middle of its way. The page is complete from the server and runs no script.",
  tags: ["order-tracker", "card"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-order-detail]", "Dec 28"] }, { expect: ["[data-order-stop][aria-current]", "Customs"] }],
});
