import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Usage",
  summary: "At rest the ring is the day. Touch it and it is a dial. Warm light rises while it heats, a quiet green stays when it is right.",
  tags: ["climate-dial", "radial-dial", "veil"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='climate-dial-status']", "22° until 23:00"] },
    { expect: ["[data-slot='climate-dial-hint']", "Then 18° for the night"] },
    { attr: ["#climate", "data-resting", "true"] },
    { click: "[data-slot='number-stepper-increment-button']" },
    { attr: ["#climate", "data-mode", "heat"] },
    { expect: ["[data-slot='climate-dial-status']", "Warming up"] },
    { expect: ["[data-slot='climate-dial-hint']", "About 5 min"] },
    { attr: ["#climate", "data-mode", "hold"] },
  ],
});
