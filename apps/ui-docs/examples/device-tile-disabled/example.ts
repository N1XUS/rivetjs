import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: Disabled",
  summary: "While the child lock is on, the oven can be read but not switched or opened.",
  tags: ["device-tile"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#oven [role='switch']", "disabled", ""] }, { click: "#lock" }, { click: "#oven [role='switch']" }, { expect: ["#oven", "180°"] }],
});
