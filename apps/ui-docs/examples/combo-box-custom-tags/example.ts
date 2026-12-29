import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ComboBox: Custom Tags",
  summary: "Pictures in the tags, and a counter in words.",
  tags: ["combo-box"],
  status: "experimental",
  frame: { height: 380 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-fold-tag]", "Martha"] },
    { expect: ["[data-fold-count]", "1 more"] },
    { click: "[data-slot=selected-tag-remove]" },
    { expect: ["[data-fold-tag]", "Fred"] },
  ],
});
