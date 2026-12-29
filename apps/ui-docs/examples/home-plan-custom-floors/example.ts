import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Custom Floor Buttons",
  summary: "The dot tells about open windows here, and the line below the name too. No whole house, no zoom buttons, colors of its own.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/styles.css", "src/cabin.ts"],
  test: [
    { attr: ["[data-home-plan-pick='up'] [data-slot='home-plan-dot']", "data-lit", "on"] },
    { expect: ["[data-slot='home-plan-title'] .home-plan__note", "All windows closed"] },
    { click: "[data-home-plan-pick='up']" },
    { expect: ["[data-slot='home-plan-title'] .home-plan__note", "2 windows open"] },
    { absent: "[data-home-plan-whole]" },
  ],
});
