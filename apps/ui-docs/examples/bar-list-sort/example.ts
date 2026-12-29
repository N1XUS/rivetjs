import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BarList: Order",
  summary: "Largest first, smallest first, or your own order. Without motion the rows jump.",
  tags: ["bar-list"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[role=radio] >> text=Smallest" }, { expect: ["[data-slot=bar-list-item]:first-child", "Podcasts"] }],
});
