import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: A Merge That Stops",
  summary: "Two files differ, so the merge waits: Resolve goes on, Cancel gives up.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 520, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=branches-status]", "2 files differ between photos and main"] },
    { click: "[data-slot=branches-main-button]" },
    { expect: ["[data-slot=branches-status]", "Everything is merged"] },
  ],
});
