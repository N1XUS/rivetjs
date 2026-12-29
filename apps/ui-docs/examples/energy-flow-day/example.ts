import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: A day",
  summary: "Drag through the day: sun, battery and grid take turns. What is later than now is expected.",
  tags: ["energy-flow", "drag", "solar"],
  status: "experimental",
  frame: { height: 500 },
  show: ["src/routes/index.tsx", "src/day.ts"],
  test: [
    { expect: ["#energy", "3:10"] },
    { press: ["#energy input", "Home"] },
    { expect: ["#energy", "12:00"] },
    { expect: ["#energy", "The battery runs the home"] },
    { click: "#energy [data-energy-now]" },
    { expect: ["#energy", "3:10"] },
  ],
});
