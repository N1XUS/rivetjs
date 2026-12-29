import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: Custom layout",
  summary: "The words stand first, three numbers of the app follow the finger, the streams come last.",
  tags: ["energy-flow"],
  status: "experimental",
  frame: { height: 580 },
  show: ["src/routes/index.tsx", "src/day.ts"],
  test: [
    { press: ["#energy input", "Home"] },
    { expect: ["#numbers", "0.0 kW"] },
    { click: "#energy [data-slot='energy-flow-now']" },
    { expect: ["#numbers", "Sold"] },
  ],
});
