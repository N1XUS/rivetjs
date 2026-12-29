import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RuleSentence: Custom Header",
  summary: "The next run stands under the name, the button to try it beside the switch.",
  tags: ["rule-sentence"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx", "src/rule.ts"],
  test: [
    { expect: ["#sunset .rule-sentence__status", "Next: today at 15:58"] },
    { click: "#sunset [data-rule-slot='when']" },
    { click: "#sunset [data-rule-option]:nth-child(3)" },
    { expect: ["#sunset .rule-sentence__status", "Waits for the front door"] },
    { click: "#sunset [data-rule-try]" },
    { expect: ["#sunset .rule-sentence__status", "Would set 2 lamps"] },
    { click: "#sunset label:has([role='switch'])" },
    { attr: ["#sunset", "data-disabled", "true"] },
  ],
});
