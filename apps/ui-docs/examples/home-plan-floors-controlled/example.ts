import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Controlled Floor",
  summary: "The floor and the whole house are signals of the app: a button outside goes to the attic.",
  tags: ["home-plan", "button"],
  status: "experimental",
  frame: { height: 540 },
  show: ["src/routes/index.tsx", "src/house.ts"],
  test: [
    { expect: ["#where", "Ground floor"] },
    { click: "[data-slot='button']" },
    { expect: ["#where", "Attic"] },
    { attr: ["[data-home-plan-pick='attic']", "aria-checked", "true"] },
    { click: "[data-home-plan-whole]" },
    { expect: ["#where", "Whole house"] },
  ],
});
