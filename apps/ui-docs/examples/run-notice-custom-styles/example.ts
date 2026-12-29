import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RunNotice: Custom Styles",
  summary: "A soft plate around the line, a smaller mark and a coloured button.",
  tags: ["run-notice"],
  status: "experimental",
  frame: { height: 160, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot=run-notice]" }],
});
