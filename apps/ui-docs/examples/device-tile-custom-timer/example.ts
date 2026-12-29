import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: Custom timer",
  summary: "Each time says what it will cost. A button of the app closes the tile.",
  tags: ["device-tile"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#heater [data-slot='device-tile-timer-option']:nth-child(2)" },
    { expect: ["#heater", "Switches off in 1 h"] },
    { click: "#done" },
    { attr: ["#heater [data-device-expand]", "aria-expanded", "false"] },
  ],
});
