import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: Languages",
  summary: "Numbers and times follow `locale`, the words come from `labels`.",
  tags: ["sensor-tile"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#kitchen", "21,4"] }, { expect: ["#kitchen", "о 8:10"] }],
});
