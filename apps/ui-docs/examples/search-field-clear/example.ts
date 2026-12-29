import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SearchField: Cleared",
  summary: "The button or Escape empties the field, and the list shows everything again.",
  tags: ["search-field"],
  status: "experimental",
  frame: { height: 220, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#shown", "Orders with riva"] }, { click: "[data-slot=search-field-clear-button]" }, { expect: ["#shown", "All orders"] }],
});
