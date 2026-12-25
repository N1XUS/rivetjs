import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ProgressCircle: Upload That Fails and Goes On",
  summary: "Ring, bar and number run on one clock. The first try loses its connection, the second one goes on from there.",
  tags: ["progress-circle", "progress-bar", "meter"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#action" },
    { attr: ["#ring", "aria-valuenow", null] },
    { attr: ["#ring", "data-failed", "true"] },
    { attr: ["#ring", "aria-valuenow", "56"] },
    { expect: ["#action", "Try again"] },
    { click: "#action" },
    { attr: ["#ring", "data-failed", null] },
    { attr: ["#ring", "data-complete", "true"] },
    { expect: ["#action", "Again"] },
    { attr: ["#storage", "aria-valuenow", "62"] },
  ],
});
