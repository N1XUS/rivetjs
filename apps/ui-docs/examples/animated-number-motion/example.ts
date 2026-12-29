import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnimatedNumber: Motion",
  summary: "A step, a wheel that passes the digits in between, and digits one after the other.",
  tags: ["animated-number"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#next" }, { expect: ["#step", "4871.50"] }, { expect: ["#wheel", "4871.50"] }],
});
