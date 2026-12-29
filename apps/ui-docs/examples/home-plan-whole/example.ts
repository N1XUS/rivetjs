import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: The Whole House",
  summary: "All floors at once, with the lights that were left on. Press a floor to go there.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/house.ts"],
  test: [
    { attr: ["[data-home-plan-whole]", "aria-pressed", "true"] },
    { expect: ["[data-slot='home-plan-title'] .home-plan__note", "7 lights on"] },
    { press: ["[data-home-plan-floor='upstairs']", "Enter"] },
    { attr: ["[data-home-plan-whole]", "aria-pressed", "false"] },
    { focused: "[data-home-plan-pick='upstairs']" },
    { expect: ["[data-slot='home-plan-title'] .home-plan__name", "Upstairs"] },
  ],
});
