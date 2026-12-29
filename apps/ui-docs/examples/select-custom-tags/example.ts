import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Select: Custom Tags",
  summary: "A coloured dot in every tag, a counter in the colour of the field.",
  tags: ["select"],
  status: "experimental",
  frame: { height: 380 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-fold-tag]", "Design"] },
    { click: "[data-slot=select-trigger]" },
    { click: "[role=option]" },
    { expect: ["[data-fold-tag]", "Docs"] },
  ],
});
