import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Colour from the value",
  summary: "A thermostat in half degrees. The colour and the words follow the number, and two buttons do the same as the dial.",
  tags: ["radial-dial", "button"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#heat [data-at='30']", 60, 10] },
    { attr: ["#heat", "data-active", null] },
    { press: ["#heat input", "Home"] },
    { attr: ["#heat input", "aria-valuetext", "10.0 degrees"] },
    { expect: ["#feel", "Frost protection"] },
    { click: "[aria-label='Warmer']" },
    { attr: ["#heat input", "aria-valuetext", "10.5 degrees"] },
    { press: ["#heat input", "End"] },
    { expect: ["#feel", "Too warm to sleep"] },
  ],
});
