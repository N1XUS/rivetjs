import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "NumberStepper: Out of the Plus Button",
  summary: "Goods that are not in the cart have only a plus button. The pill comes out of it, and a bin takes the last one away.",
  tags: ["number-stepper"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#tea [data-slot=number-stepper-group]", "data-collapsed", "true"] },
    { click: "#tea [data-slot=number-stepper-increment-button]" },
    { attr: ["#tea [data-slot=number-stepper-group]", "data-collapsed", null] },
    { attr: ["#tea [data-slot=number-stepper-group]", "data-last", "true"] },
    { expect: ["#total", "\u20ac14.10"] },
    { click: "#tea [data-slot=number-stepper-decrement-button]" },
    { attr: ["#tea [data-slot=number-stepper-group]", "data-collapsed", "true"] },
    { focused: "#tea [data-slot=number-stepper-increment-button]" },
  ],
});
