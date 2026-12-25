import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BarList: Usage",
  summary: "Traffic sources, sorted by value, with compact numbers.",
  tags: ["bar-list", "card"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["li:first-child", "Search"] }, { expect: ["li:first-child", "18K"] }],
});
