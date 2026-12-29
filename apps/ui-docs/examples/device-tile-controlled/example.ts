import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: Controlled",
  summary: "The app holds which tile is open. The line above opens the one it is about.",
  tags: ["device-tile"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#show" },
    { attr: ["#freezer", "data-open", ""] },
    { expect: ["#open", "Freezer is open"] },
    { click: "#freezer [data-device-close]" },
    { expect: ["#open", "All tiles are closed"] },
  ],
});
