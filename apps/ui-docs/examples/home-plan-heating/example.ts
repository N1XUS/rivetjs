import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Heating",
  summary: "Warm water leaves the boiler, blue comes back. Press a room to set its temperature, then its radiator to turn it off.",
  tags: ["home-plan", "number-stepper", "segment"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx", "src/layer.ts", "src/heating.ts", "src/pipes.ts", "src/house.ts"],
  test: [
    { click: "[data-slot='segment'] [role='radio']:nth-of-type(2)" },
    { expect: ["[data-slot='home-plan-title'] .home-plan__note", "Heating 2 rooms"] },
    { press: ["[data-home-plan-room='study']", "Enter"] },
    { attr: ["#house", "data-room", "study"] },
    { name: ["#dial", "Temperature"] },
    { click: "[data-home-plan-back]" },
    { press: ["[data-home-plan-room='utility']", "Enter"] },
    { expect: ["#boiler", "out"] },
  ],
});
