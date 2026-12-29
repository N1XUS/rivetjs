import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BarList: Custom Row",
  summary: "A medal for the first three. It goes with the rank, not with the page.",
  tags: ["bar-list"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#next" }, { expect: ["[data-slot=bar-list-item]:first-child", "Guides"] }],
});
