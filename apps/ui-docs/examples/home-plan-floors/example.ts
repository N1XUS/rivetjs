import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Several Floors",
  summary: "Press a floor or pull its button up and down. The stairs in the open room lead to the next floor.",
  tags: ["home-plan", "device"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/cabin.ts"],
  test: [
    { attr: ["[data-home-plan-pick='down']", "aria-checked", "true"] },
    { click: "[data-home-plan-pick='up']" },
    { attr: ["[data-home-plan-pick='up']", "aria-checked", "true"] },
    { expect: ["[data-slot='home-plan-title'] .home-plan__name", "Loft"] },
    { press: ["[data-home-plan-pick='up']", "ArrowDown"] },
    { focused: "[data-home-plan-pick='down']" },
    { press: ["[data-home-plan-room='room']", "Enter"] },
    { click: "[data-home-plan-stairs='room loft']" },
    { attr: ["#cabin", "data-room", "loft"] },
    { focused: "[data-home-plan-back]" },
    { attr: ["[data-home-plan-pick='up']", "aria-checked", "true"] },
  ],
});
