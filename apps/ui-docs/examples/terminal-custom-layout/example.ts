import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Terminal: Custom Layout",
  summary: "The head in another order, with a place for the machine, and a row of buttons below the output.",
  tags: ["terminal"],
  status: "experimental",
  frame: { height: 330, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-slot=terminal-header]", "Server 2"] }, { matches: "#again" }],
});
