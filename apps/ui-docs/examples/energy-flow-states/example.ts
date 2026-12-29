import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: States",
  summary: "Sun is left over, the battery helps, the grid feeds the home, and an evening that is still to come.",
  tags: ["energy-flow"],
  status: "experimental",
  frame: { height: 900, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#sun", "Battery full, the rest is sold"] },
    { expect: ["#battery", "The battery runs the home"] },
    { expect: ["#grid", "Power comes from the grid"] },
    { expect: ["#later", "Expected: the battery runs the home"] },
  ],
});
