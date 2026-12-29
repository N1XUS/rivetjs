import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ContextMeter: Nearly full",
  summary: "The colour changes at a share of yours, and a cleanup makes room.",
  tags: ["context-meter"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: ".context-meter__trigger[data-full=true]" }, { click: ".context-meter__cleanup" }, { expect: [".context-meter__remaining", "147K freed"] }],
});
