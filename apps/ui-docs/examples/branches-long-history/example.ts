import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Long History",
  summary: "A thousand commits and forty merged branches. Only rows near the screen are moved.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 660 },
  show: ["src/routes/index.tsx", "src/commits.ts"],
  test: [
    { expect: ["[data-slot=branches-status]", "2 branches not merged yet"] },
    { click: "[data-slot=branches-main-button]" },
    { expect: ["[data-branches-rows] > li:first-child", "Fix a typing mistake"] },
  ],
});
