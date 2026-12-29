import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderTracker: Late, nobody home, delivered",
  summary: "What went wrong is said in words and in another color. A delivered parcel is open and has a tick.",
  tags: ["order-tracker"],
  status: "experimental",
  frame: { height: 780, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#late[data-status=late]" }, { matches: "#failed[data-parcel=packed]" }, { matches: "#delivered[data-parcel=delivered]" }],
});
