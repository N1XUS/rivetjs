import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Zoom",
  summary: "Two fingers, a trackpad, two taps, + and − bring it closer. One finger that only passes over still scrolls the page.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { attr: ["#home", "data-view", "3d"] },
    { press: ["[data-home-plan-room='living']", "+"] },
    { expect: ["[data-slot='home-plan-zoom-value']", "1.5×"] },
    { press: ["[data-home-plan-room='living']", "0"] },
    { attr: ["[data-slot='home-plan-zoom']", "data-shown", null] },
  ],
});
