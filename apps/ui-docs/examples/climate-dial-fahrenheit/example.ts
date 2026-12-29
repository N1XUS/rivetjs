import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Fahrenheit",
  summary: "Every number is yours: 50 to 86 °F in whole steps, and a clock with AM and PM.",
  tags: ["climate-dial"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='climate-dial-status']", "70°F until 11 PM"] },
    { click: "[data-slot='number-stepper-increment-button']" },
    { attr: ["[data-slot='radial-dial-input']", "aria-valuetext", "71°F"] },
    { expect: ["[data-slot='climate-dial-hint']", "To 71°F"] },
  ],
});
