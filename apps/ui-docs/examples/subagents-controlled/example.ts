import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Subagents: Controlled",
  summary: "A signal of the app opens and folds the list. `isAutoFolding={false}` leaves it to the app alone.",
  tags: ["subagents"],
  status: "experimental",
  frame: { height: 360, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#who" }, { matches: "[data-slot=subagents-header][aria-expanded=true]" }],
});
