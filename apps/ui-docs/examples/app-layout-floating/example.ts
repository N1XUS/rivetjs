import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Cards",
  summary: 'variant="cards": the bar and the menu float as rounded cards.',
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 516, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#app-layout-floating[data-variant=cards][data-open]" }],
});
