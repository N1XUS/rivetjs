import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Custom inside",
  summary: "The air in the middle of the ring, and a button there that opens a window.",
  tags: ["climate-dial"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#air", "61 %"] }, { click: "#air" }, { expect: ["#air", "Airing"] }],
});
