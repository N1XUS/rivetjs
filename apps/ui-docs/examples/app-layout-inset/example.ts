import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AppLayout: Inset",
  summary: 'variant="inset": the page sits on a raised, rounded surface next to the menu.',
  tags: ["app-layout", "layout"],
  status: "experimental",
  frame: { height: 532, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#app-layout-inset[data-variant=inset][data-open]" }],
});
