import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: With scenes",
  summary: "A scene asks the lamps, the blinds and the door. The plan shows each one when it has done it.",
  tags: ["home-plan", "scene-button", "device"],
  status: "experimental",
  frame: { height: 600 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { expect: ["#status", "Everything answers"] },
    { click: "#night" },
    { attr: ["#night", "aria-pressed", "true"] },
    { expect: ["#status [role='status']", "Blind didn’t answer"] },
    { press: ["[data-home-plan-room='living']", "Enter"] },
    { attr: ["[data-home-plan-device='livingBlind']", "aria-label", "Blind, No answer"] },
    { click: "[data-home-plan-device='livingBlind']" },
    { attr: ["[data-home-plan-device='livingBlind']", "aria-label", "Blind, Closed"] },
  ],
});
