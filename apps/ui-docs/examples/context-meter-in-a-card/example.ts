import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ContextMeter: In a card",
  summary: "The same parts without a popover, for a settings page.",
  tags: ["context-meter", "card"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: [".context-meter__used", "117 GB of 200 GB"] }],
});
