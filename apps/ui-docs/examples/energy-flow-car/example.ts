import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: A car, no battery",
  summary: "A place nobody speaks about is not drawn. The car is fed through the home.",
  tags: ["energy-flow"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#energy [data-energy-place='car']", "3.6 kW"] },
    { press: ["#energy input", "Home"] },
    { expect: ["#energy", "Power comes from the grid"] },
    { click: "#energy [data-energy-now]" },
    { expect: ["#energy", "12:30"] },
  ],
});
