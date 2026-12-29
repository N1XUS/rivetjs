import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: Custom status",
  summary: "The status is a number that rolls. It grows with the tile, and the switch has a flame on it.",
  tags: ["device-tile"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#warmer" }, { attr: ["#boiler", "data-state", "on"] }, { click: "#boiler [data-device-expand]" }, { attr: ["#boiler", "data-open", ""] }],
});
