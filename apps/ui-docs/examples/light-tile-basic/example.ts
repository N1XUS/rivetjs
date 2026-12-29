import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LightTile: Usage",
  summary: "Tap a tile to turn a lamp off and on. Pull it sideways to dim it. A blind says how far it is open.",
  tags: ["light-tile", "cell-slider"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#ceiling output", "40%"] },
    { click: "#ceiling" },
    { expect: ["#ceiling output", "Off"] },
    { click: "#ceiling" },
    { expect: ["#ceiling output", "40%"] },
    { click: "#desk" },
    { expect: ["#desk output", "70%"] },
    { press: ["#blind input", "ArrowRight"] },
    { expect: ["#blind output", "65%"] },
    { press: ["#blind input", "End"] },
    { expect: ["#blind output", "Open"] },
    { press: ["#blind input", "Enter"] },
    { expect: ["#blind output", "Closed"] },
  ],
});
