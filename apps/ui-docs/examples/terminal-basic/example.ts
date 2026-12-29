import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Terminal: Usage",
  summary: "A run of tests that passes folds into its head. One that fails stays open at the line that says why.",
  tags: ["terminal"],
  status: "experimental",
  frame: { height: 380, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#run-pass" },
    { matches: "#tests[data-status=running]" },
    { matches: "#tests[data-status=passed]" },
    { matches: "#tests [data-slot=terminal-header][aria-expanded=false]" },
    { click: "#run-fail" },
    { matches: "#tests[data-status=failed]" },
    { matches: "#tests [data-slot=terminal-header][aria-expanded=true]" },
  ],
});
