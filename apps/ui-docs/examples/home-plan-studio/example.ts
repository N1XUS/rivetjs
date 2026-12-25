import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: A plan of your own",
  summary: "Three rooms around a corner, written as plain data. The room that is open is yours to hold.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#home", "data-view", "flat"] },
    { click: "#to-bath" },
    { attr: ["#home", "data-room", "bath"] },
    { attr: ["#to-bath", "aria-pressed", "true"] },
    { click: "[data-home-plan-back]" },
    { attr: ["#to-bath", "aria-pressed", "false"] },
  ],
});
