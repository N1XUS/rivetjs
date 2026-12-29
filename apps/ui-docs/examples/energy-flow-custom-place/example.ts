import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: Custom place",
  summary: "A heat pump stands where the car would, and the battery shows its charge as a bar. The others are ours.",
  tags: ["energy-flow"],
  status: "experimental",
  frame: { height: 540 },
  show: ["src/routes/index.tsx", "src/day.ts"],
  test: [
    { click: "#pump" },
    { expect: ["#energy [data-energy-place='car']", "Heat pump"] },
    { expect: ["#energy [data-energy-place='car']", "1.8 kW"] },
    { expect: ["#energy [data-energy-place='battery']", "Garage"] },
  ],
});
