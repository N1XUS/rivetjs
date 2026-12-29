import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Controlled",
  summary: "The app holds the volume: a button beside the remote sets it, and the bar follows.",
  tags: ["tv-remote"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#night" },
    { expect: ["#tv [data-tv-volume]", "10"] },
    { expect: ["#said", "10 of 100"] },
    { press: ["#tv input", "ArrowUp"] },
    { expect: ["#said", "15 of 100"] },
  ],
});
