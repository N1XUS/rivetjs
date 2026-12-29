import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: Other units",
  summary: "Pressure in psi, water in gallons.",
  tags: ["watering-zones", "i18n"],
  status: "experimental",
  frame: { height: 360, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: [".watering-zones__pump", "psi"] },
    { attr: ["[data-watering-knob='stopAt']", "aria-valuetext", "32 psi"] },
    { press: ["[data-watering-row='lawn']", "ArrowRight"] },
    { press: ["[data-watering-row='lawn']", "Enter"] },
    { expect: [".watering-zones__line", "gal"] },
  ],
});
