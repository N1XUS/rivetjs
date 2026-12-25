import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Usage",
  summary: "Press a room to go in, drag to turn the home. In a room every lamp and blind is a button.",
  tags: ["home-plan", "device"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { attr: ["#home", "data-view", "3d"] },
    { press: ["[data-home-plan-room='living']", "Enter"] },
    { attr: ["#home", "data-room", "living"] },
    { click: "[data-home-plan-device='ceiling']" },
    { attr: ["[data-home-plan-device='ceiling']", "aria-label", "Ceiling, 80%"] },
    { press: ["[data-home-plan-back]", "Escape"] },
    { focused: "[data-home-plan-room='living']" },
    { click: "#home [role='radio']:nth-of-type(1)" },
    { attr: ["#home", "data-view", "flat"] },
  ],
});
