import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Files That Differ",
  summary: "The merge stops. Choose a version of each file, then it can go on.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot=branches-main-button]" },
    { expect: ["[data-slot=branches-status]", "2 files differ between photos and main"] },
    { click: "[aria-label='Version of pier.tsx'] button:first-of-type" },
    { click: "[aria-label='Version of search.ts'] button:last-of-type" },
    { click: "[data-slot=branches-main-button]" },
    { expect: ["[data-slot=branches-status]", "Everything is merged"] },
  ],
});
