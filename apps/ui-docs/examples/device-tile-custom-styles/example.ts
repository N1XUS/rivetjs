import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: Custom styles",
  summary: "Square corners, a warm fill and a square switch: variables on the group, classes on the parts.",
  tags: ["device-tile"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot='device-tile']:nth-child(2) [role='switch']" }, { attr: ["[data-slot='device-tile']:nth-child(2)", "data-state", "on"] }],
});
