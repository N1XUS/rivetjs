import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DeviceTile: Finished",
  summary: "The fill is how far the work is. At the end the icon hops once and the words say what to do.",
  tags: ["device-tile", "progress"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#washing", "35 min left"] },
    { click: "#report" },
    { expect: ["#washing", "Take it out"] },
    { attr: ["#washing", "data-finished", "true"] },
    { click: "#report" },
    { expect: ["#washing", "63 min left"] },
  ],
});
