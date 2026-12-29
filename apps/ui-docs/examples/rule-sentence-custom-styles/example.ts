import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RuleSentence: Custom Styles",
  summary: "Smaller words, square slots in a color of the app, and a full button.",
  tags: ["rule-sentence", "styling"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#styled [data-rule-slot='level']" },
    { click: "#styled [data-rule-option]:nth-child(3)" },
    { expect: ["#styled [data-rule-slot='level']", "bright"] },
  ],
});
