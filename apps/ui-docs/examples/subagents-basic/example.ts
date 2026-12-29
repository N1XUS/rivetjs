import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Subagents: Usage",
  summary: "Three helpers at the same time, each with its own words. The card folds when the last one is done.",
  tags: ["subagents"],
  status: "experimental",
  frame: { height: 400, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#send" },
    { matches: "#helpers[data-status=running]" },
    { matches: "#helpers[data-status=done]" },
    { matches: "#helpers [aria-expanded=false]" },
  ],
});
