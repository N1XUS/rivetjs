import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RuleSentence: Languages",
  summary: "The sentence is data, so every language has its own order of words, from the left or from the right.",
  tags: ["rule-sentence", "i18n", "rtl"],
  status: "experimental",
  frame: { height: 760 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#rule-uk [data-rule-slot='when']" },
    { click: "#rule-uk [data-rule-option]:nth-child(2)" },
    { expect: ["#rule-uk [data-rule-slot='when']", "відчиняються двері"] },
    { click: "#rule-he [data-rule-slot='what']" },
    { click: "#rule-he [data-rule-option]:nth-child(2)" },
    { expect: ["#rule-he [data-rule-slot='what']", "מנורת המסדרון"] },
    { expect: ["#rule-de [data-rule-slot='what']", "das Licht im Flur"] },
  ],
});
