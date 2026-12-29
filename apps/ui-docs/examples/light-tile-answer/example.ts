import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LightTile: Slow lamps",
  summary: "The fill is pale until the lamp has done it. The reading lamp has a loose plug: its first try gets no answer, the next one works.",
  tags: ["light-tile", "cell-slider", "device"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#floor" },
    { attr: ["#floor", "data-face", "asked"] },
    { expect: ["#floor output", "Off"] },
    { attr: ["#floor", "data-face", "ok"] },
    { click: "#reading" },
    { attr: ["#reading", "data-face", "unanswered"] },
    { expect: ["#reading output", "No answer"] },
    { click: "#reading" },
    { expect: ["#reading output", "70%"] },
    { attr: ["#reading", "data-face", "ok"] },
  ],
});
