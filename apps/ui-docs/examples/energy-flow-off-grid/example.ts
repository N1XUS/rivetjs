import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: Off the grid",
  summary: "A cabin without a grid. The sentence is the one of the app: how long the battery will last.",
  tags: ["energy-flow"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/day.ts"],
  test: [
    { press: ["#energy input", "Home"] },
    { expect: ["#energy", "lasts for"] },
    { click: "#energy [data-slot='energy-flow-now']" },
    { expect: ["#energy", "The battery is filling"] },
  ],
});
