import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Disabled",
  summary: "A window is open: the dial and both buttons stand still until it is shut.",
  tags: ["climate-dial"],
  status: "experimental",
  frame: { height: 540, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#climate", "data-disabled", "true"] },
    { click: "#window" },
    { click: "[data-slot='number-stepper-increment-button']" },
    { attr: ["#climate", "data-mode", "heat"] },
  ],
});
