import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: States",
  summary: "Still, on its way, no answer, and switched off by the wind.",
  tags: ["blind-control"],
  status: "experimental",
  frame: { height: 1100, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#ok [data-slot='blind-control-status']", "60% open"] },
    { expect: ["#asked [data-slot='blind-control-status']", "Coming down"] },
    { expect: ["#lost [data-slot='blind-control-status']", "No answer"] },
    { attr: ["#off", "data-disabled", "true"] },
  ],
});
