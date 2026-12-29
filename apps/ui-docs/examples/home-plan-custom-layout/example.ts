import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Custom Layout",
  summary: "One button that turns, and in a room a slider for its lamps on the picture itself. A finger on the slider does not turn the home.",
  tags: ["home-plan", "slider"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { press: ["[data-home-plan-room='kitchen']", "Enter"] },
    { expect: ["#light", "Kitchen"] },
    { press: ["#light input", "ArrowRight"] },
    { attr: ["#light input", "value", "81"] },
    { click: "[data-home-plan-back]" },
    { absent: "#light" },
  ],
});
