import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: Live",
  summary: "New values widen and thin out the streams on their way. Nothing jumps.",
  tags: ["energy-flow", "live"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx", "src/day.ts"],
  test: [
    { expect: ["#energy [data-energy-place='home']", "0.6 kW"] },
    { click: "#oven" },
    { expect: ["#energy [data-energy-place='home']", "4.2 kW"] },
    { expect: ["#energy", "Sun and battery share the work"] },
  ],
});
