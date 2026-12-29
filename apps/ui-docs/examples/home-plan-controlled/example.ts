import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Controlled",
  summary: "Room and view are signals of the app: the switch and the line below belong to the page, the plan has no buttons of its own.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { expect: ["#where", "Whole home, standing"] },
    { click: "[data-slot='switch']" },
    { expect: ["#where", "Whole home, flat"] },
    { attr: ["#home", "data-view", "flat"] },
    { press: ["[data-home-plan-room='kitchen']", "Enter"] },
    { expect: ["#where", "Kitchen, flat"] },
  ],
});
