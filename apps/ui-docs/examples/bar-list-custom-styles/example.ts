import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BarList: Tailwind CSS",
  summary: "Own colour by variable, flat rows by class.",
  tags: ["bar-list"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=bar-list-item]:first-child", "Search"] }, { matches: "[data-slot=bar-list-bar]" }],
});
