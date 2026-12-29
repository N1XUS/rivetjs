import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Aurora: Looks and Pause",
  summary: "Four looks of the same light, and one button that holds all of them.",
  tags: ["aurora", "card", "button"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#glow .aurora[data-look=glow]" },
    { matches: "#own .aurora[data-look=custom]" },
    { click: "#pause" },
    { attr: ["#glow .aurora", "data-paused", "true"] },
    { expect: ["#pause", "Play motion"] },
  ],
});
