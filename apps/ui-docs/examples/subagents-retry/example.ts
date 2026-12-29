import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Subagents: Try Again",
  summary: "One helper has failed. The card stays open, says that somebody is needed and offers another try for that one alone.",
  tags: ["subagents"],
  status: "experimental",
  frame: { height: 330, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=subagents-title]", "Needs you"] },
    { click: "[data-slot=subagents-item][data-status=failed] button" },
    { matches: "#helpers[data-status=done]" },
  ],
});
