import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: Controlled",
  summary: "The buttons set the moment, the line under them says what an hour of it costs.",
  tags: ["energy-flow"],
  status: "experimental",
  frame: { height: 580 },
  show: ["src/routes/index.tsx", "src/day.ts"],
  test: [{ click: "#evening" }, { expect: ["#energy", "7:00"] }, { expect: ["#price", "7 PM"] }, { click: "#now" }, { expect: ["#price", "Now"] }],
});
