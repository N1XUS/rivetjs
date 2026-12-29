import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RuleSentence: Custom Options",
  summary: "Options with an icon and a second line. Only the words fly into the sentence.",
  tags: ["rule-sentence"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#leave [data-rule-slot='when']" },
    { expect: ["#leave [data-rule-option]:nth-child(2)", "The hub knows it from the phones"] },
    { key: "t" },
    { key: "Enter" },
    { expect: ["#leave [data-rule-slot='when']", "the last person leaves"] },
    { absent: "#leave [role='listbox']" },
  ],
});
