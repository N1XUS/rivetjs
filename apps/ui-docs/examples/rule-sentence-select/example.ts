import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RuleSentence: A Select in a Slot",
  summary: "For many choices: a Select of its own. The slot stays open while its list is used.",
  tags: ["rule-sentence", "select"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#speaker [data-rule-slot='where']" },
    { click: "#speaker [data-rule-options] button" },
    { click: "[role='listbox'] [role='option']:nth-child(3)" },
    { expect: ["#speaker [data-rule-slot='where']", "the kitchen"] },
    { attr: ["#speaker [data-rule-slot='where']", "aria-expanded", "true"] },
  ],
});
