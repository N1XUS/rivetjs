import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RelativeTime: Usage",
  summary: "Short and long forms, past and future. Hover or focus one for the exact date.",
  tags: ["relative-time"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["div:nth-of-type(2) > dd time", "47 minutes ago"] },
    { expect: ["div:nth-of-type(3) > dd time", "in 3 hours"] },
    { hover: "div:nth-of-type(2) > dd time" },
    { matches: "[role=tooltip]" },
  ],
});
