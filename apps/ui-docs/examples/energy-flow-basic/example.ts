import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: Basic",
  summary: "Drag through the day. What is later than now is expected.",
  tags: ["energy-flow"],
  status: "experimental",
  frame: { height: 500 },
  show: ["src/routes/index.tsx", "src/day.ts"],
  test: [
    { press: ["#energy input", "Home"] },
    { expect: ["#energy", "The battery runs the home"] },
    { click: "#energy [data-slot='energy-flow-now']" },
    { expect: ["#energy", "2:00"] },
  ],
});
