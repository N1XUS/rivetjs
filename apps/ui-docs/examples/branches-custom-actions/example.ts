import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Custom Actions",
  summary: "An open commit lists its files and grows as much as they need.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 400, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-branches-row='9f31c07'] [data-branches-actions]", "search.ts"] },
    { click: "[data-branches-row='71d0b3a'] [data-branches-press]" },
    { expect: ["[data-branches-row='71d0b3a'] [data-branches-actions]", "clock.ts"] },
    { attr: ["[data-branches-row='9f31c07']", "data-open", null] },
  ],
});
