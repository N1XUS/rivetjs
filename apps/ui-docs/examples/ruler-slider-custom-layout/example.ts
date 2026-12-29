import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RulerSlider: Custom Layout",
  summary: "The ruler above, the number between two buttons of the app below.",
  tags: ["ruler-slider", "button"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#oven button[aria-label='5 degrees more']" },
    { expect: ["#oven [data-ruler-number]", "185"] },
    { attr: ["#oven input[type=range]", "aria-valuetext", "185 °C"] },
    { press: ["#oven input[type=range]", "End"] },
    { matches: "#oven button[aria-label='5 degrees more']:disabled" },
  ],
});
