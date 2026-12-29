import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: Custom styles",
  summary: "Another surface, line and band by variables, square corners and a serif number by classes.",
  tags: ["sensor-tile"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["#wine input", "Home"] }, { expect: ["#wine", "12.4°"] }],
});
