import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AmountInput: Presets and a second currency",
  summary: "Three amounts between the number and the keys, a dollar price under it, and a key for two zeros. They go away while it is sent.",
  tags: ["amount-input", "button"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#preset-2000" },
    { expect: ["[data-amount-text]", "€20"] },
    { expect: ["[data-amount-note]", "$21.60"] },
    { click: "[data-amount-key='00']" },
    { expect: ["[data-amount-text]", "€2,000"] },
  ],
});
