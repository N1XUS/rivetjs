import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Tooltip: Toolbar",
  summary: "One tooltip for a row of buttons: it slides to the next one, changes its width and its words.",
  tags: ["tooltip", "toolbar"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [{ hover: "button[aria-label='Bold']" }, { matches: "[role=tooltip]" }],
});
