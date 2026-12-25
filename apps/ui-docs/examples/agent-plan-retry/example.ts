import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AgentPlan: Retry",
  summary: "A failed step says what went wrong and offers another try.",
  tags: ["agent-plan"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#import .agent-plan__item[data-status=failed]", "Lost connection after 8,200 rows"] },
    { click: "#import .agent-plan__item[data-status=failed] button" },
    { matches: "#import[data-status=running]" },
    { matches: "#import[data-status=done]" },
  ],
});
