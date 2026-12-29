import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldMenu: Custom Action",
  summary: "Two lines in an action. Typing the first letters finds it by its name.",
  tags: ["hold-menu"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["#photo", "Enter"] }, { key: "t" }, { focused: "[data-hold-name='Trip']" }, { expect: ["[data-hold-name='Trip']", "312 photos"] }],
});
