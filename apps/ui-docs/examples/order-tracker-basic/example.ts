import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderTracker: Usage",
  summary: "Where the parcel is, when it comes, and what happened.",
  tags: ["order-tracker"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-order-title]", "On the way"] }, { expect: ["[data-order-stop][aria-current]", "Sent"] }],
});
