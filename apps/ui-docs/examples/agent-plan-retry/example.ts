import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AgentPlan: Retry",
  summary: "The copy lost its connection. Press Retry: it goes on from the row it reached.",
  tags: ["agent-plan"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#import .agent-plan__item[data-status=failed]", "Lost connection after 8,200"] },
    { click: "#import .agent-plan__item[data-status=failed] button" },
    { matches: "#import[data-status=running]" },
    { matches: "#import[data-status=done] [data-words='Nothing missing']" },
  ],
});
