import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadioButtonGroup: Grid Layout",
  summary: "Cards side by side in equal columns, the default layout.",
  tags: ["radio-button-group"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: ".radio-button-group--inline" },
    { click: "[data-slot=radio-button-group-item]:has(input[value=camera])" },
    { attr: ["[data-slot=radio-button-group-item]:has(input[value=camera])", "data-selected", "true"] },
  ],
});
