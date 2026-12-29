import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SensorTile: Custom layout",
  summary: "A low tile without the drawing. A finger on it still goes back in time, and a component of the app shows the battery.",
  tags: ["sensor-tile"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#soil", "41%"] }, { press: ["#soil input", "Home"] }, { expect: ["#soil", "62%"] }, { attr: ["#battery", "hidden", ""] }],
});
