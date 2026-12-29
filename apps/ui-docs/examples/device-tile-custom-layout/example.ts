import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: Custom layout",
  summary: "A robot starts with a button of the app in place of the switch, and says that its bag is full.",
  tags: ["device-tile"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#robot", "Charged"] }, { click: "#start" }, { expect: ["#robot", "Cleaning"] }, { expect: ["#start", "Stop"] }],
});
