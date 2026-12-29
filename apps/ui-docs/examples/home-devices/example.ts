import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "A home on one screen",
  summary: "EnergyFlow, scenes, devices and sensors together. A scene asks the devices, their tiles wait for the answer.",
  tags: ["energy-flow", "scene-button", "device-tile", "sensor-tile"],
  status: "experimental",
  frame: { height: 720 },
  show: ["src/routes/index.tsx", "src/day.ts"],
  test: [
    { attr: ["#heater", "data-state", "on"] },
    { click: "#evening" },
    { attr: ["#tv", "data-state", "on"] },
    { click: "#night" },
    { attr: ["#tv", "data-state", "off"] },
    { attr: ["#heater", "data-state", "off"] },
  ],
});
