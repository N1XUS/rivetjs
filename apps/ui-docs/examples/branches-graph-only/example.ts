import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Graph Only",
  summary: "Without header and footer: something to read and to switch.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-branches-rows] [data-branches-name=photos]" },
    { attr: ["[data-branches-rows] [data-branches-name=photos]", "aria-pressed", "true"] },
    { absent: "[data-slot=branches-footer]" },
  ],
});
