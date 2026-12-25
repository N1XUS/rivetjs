import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: Alarm without an answer",
  summary: "The action returns a promise. When it fails the tile says so and offers another try.",
  tags: ["sensor-tile", "alarm", "async"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#toggle" },
    { expect: ["#smoke", "Smoke!"] },
    { click: "#smoke button" },
    { expect: ["#smoke", "Asked, no answer yet"] },
    { expect: ["#smoke", "Try again"] },
    { click: "#smoke button" },
    { expect: ["#smoke", "Siren is off"] },
    { click: "#toggle" },
    { expect: ["#smoke", "Checked today"] },
  ],
});
