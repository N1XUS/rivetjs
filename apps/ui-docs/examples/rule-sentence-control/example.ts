import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RuleSentence: Your own control",
  summary: "A slot can open any control. The words in the sentence follow it.",
  tags: ["rule-sentence", "slider"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#night [data-rule-slot='level']" },
    { press: ["#night input[type='range']", "ArrowRight"] },
    { expect: ["#night [data-rule-slot='level']", "45 %"] },
    { click: "#night [data-rule-slot='level']" },
    { attr: ["#night [data-rule-slot='level']", "aria-expanded", "false"] },
  ],
});
