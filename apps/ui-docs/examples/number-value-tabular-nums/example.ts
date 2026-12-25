import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "NumberValue: Tabular Nums",
  summary: "Every digit has the same width, so a column lines up and a changing value does not jitter. isTabular={false} turns it off.",
  tags: ["number-value"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    {
      matches: "#nv-tabular .number-value--tabular",
    },
  ],
});
