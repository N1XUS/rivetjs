import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Disabled",
  summary: "Commits can be read, but nothing can be asked for: while the app works, for example.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 460, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-slot=branches]", "data-disabled", "true"] },
    { click: "[data-branches-row='71d0b3a'] [data-branches-press]" },
    { attr: ["[data-branches-row='71d0b3a']", "data-open", ""] },
  ],
});
