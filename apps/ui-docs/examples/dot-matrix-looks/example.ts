import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DotMatrix: Looks",
  summary: "Fine dots, large dots, pixels and a soft mound.",
  tags: ["dot-matrix", "card"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#fine .dot-matrix[data-look=dither] canvas" },
    { matches: "#pixel .dot-matrix[data-look=pixel]" },
    { matches: "#glow .dot-matrix[data-look=glow]" },
  ],
});
