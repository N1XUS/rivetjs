import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Terminal: Long Output",
  summary: "3,000 lines were printed. The last 200 are kept, eight are seen at once, and the first row says how many are missing.",
  tags: ["terminal"],
  status: "experimental",
  frame: { height: 330, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=terminal-hidden]", "2,800 earlier lines hidden"] }],
});
