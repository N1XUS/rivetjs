import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DotMatrix: Motion",
  summary: "The same dots with every motion. A change blends, it never cuts.",
  tags: ["dot-matrix", "segment"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#m-pulse" },
    { attr: ["#sync .dot-matrix", "data-motion", "pulse"] },
    { click: "#m-none" },
    { attr: ["#sync .dot-matrix", "data-motion", "none"] },
    { click: "#pause" },
    { attr: ["#sync .dot-matrix", "data-paused", "true"] },
  ],
});
