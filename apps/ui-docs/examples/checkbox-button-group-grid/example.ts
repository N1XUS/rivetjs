import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CheckboxButtonGroup: Grid Layout",
  summary: "Cards side by side in equal columns, the default layout.",
  tags: ["checkbox-button-group"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: ".checkbox-button-group--inline" },
    { click: "[data-slot=checkbox-button-group-item]:has(input[value=camera])" },
    { attr: ["[data-slot=checkbox-button-group-item]:has(input[value=camera])", "data-selected", "true"] },
  ],
});
