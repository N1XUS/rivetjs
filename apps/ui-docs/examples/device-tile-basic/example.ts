import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: Usage",
  summary: "Pale while the device was only asked, full when it has answered.",
  tags: ["device-tile", "device", "switch"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#lamp", "On"] },
    { click: "#heater [role='switch']" },
    { attr: ["#heater", "data-state", "asked"] },
    { attr: ["#heater", "data-state", "on"] },
    { expect: ["#heater", "1.5 kW"] },
    { click: "#lamp [role='switch']" },
    { attr: ["#lamp", "data-state", "off"] },
  ],
});
