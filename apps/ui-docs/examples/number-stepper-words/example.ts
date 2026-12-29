import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "NumberStepper: Words for Values",
  summary: "Values that mean something of their own are written in words. The pill keeps the width of the longest.",
  tags: ["number-stepper"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#rest [data-slot=number-stepper-decrement-button]" },
    { expect: ["#rest [data-slot=number-stepper-display]", "No pause"] },
    { described: ["#rest input", "No pause"] },
    { click: "#rounds [data-slot=number-stepper-increment-button]" },
    { expect: ["#rounds [data-slot=number-stepper-display]", "Until I stop"] },
  ],
});
