import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnimatedNumber: Tailwind CSS",
  summary: "Every part takes your classes, the digits too while they move.",
  tags: ["animated-number"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#raise" }, { expect: ["#price", "64"] }],
});
