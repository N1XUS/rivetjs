import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: Custom styles",
  summary: "Classes on the parts and three variables for the streams.",
  tags: ["energy-flow"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx", "src/day.ts"],
  test: [{ press: ["#energy input", "Home"] }, { expect: ["#energy", "The battery runs the home"] }],
});
