import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Custom styles",
  summary: "Violet light and a violet handle while it heats, square buttons.",
  tags: ["climate-dial"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#climate", "data-mode", "heat"] },
    { click: "[data-slot='number-stepper-increment-button']" },
    { expect: ["[data-slot='climate-dial-hint']", "To 22.5°"] },
  ],
});
