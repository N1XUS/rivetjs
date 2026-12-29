import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RuleSentence: Saved, or not",
  summary: "While a change is on its way its word is pale. If nobody took it, the old word comes back.",
  tags: ["rule-sentence", "error", "async"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#heat [data-rule-slot='level']" },
    { click: "#heat [data-rule-option]:nth-child(2)" },
    { attr: ["#heat [data-rule-slot='level']", "aria-busy", "true"] },
    { expect: ["#heat [data-rule-slot='level']", "19°"] },
    { attr: ["#heat [data-rule-slot='level']", "aria-busy", null] },
    { click: "#heat [data-rule-slot='level']" },
    { click: "#heat [data-rule-option]:nth-child(3)" },
    { expect: ["#heat [role='status']", "Not saved. Try again"] },
    { expect: ["#heat [data-rule-slot='level']", "19°"] },
  ],
});
