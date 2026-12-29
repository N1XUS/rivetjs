import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnimatedNumber: Custom Text",
  summary: "`formatText` writes the value your way. Only the digits move, the words stand still.",
  tags: ["animated-number"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#more" }, { expect: ["#ride", "2 h 0 min"] }, { click: "#more" }, { expect: ["#ride", "2 h 1 min"] }],
});
