import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RuleSentence: Usage",
  summary: "An automation one can read. Press a coloured word to change it, or try the whole sentence.",
  tags: ["rule-sentence", "automation", "picker"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx", "src/rule.ts"],
  test: [
    { expect: ["#rule [data-rule-slot='when']", "the sun sets"] },
    { click: "#rule [data-rule-slot='when']" },
    { attr: ["#rule [data-rule-slot='when']", "aria-expanded", "true"] },
    { click: "#rule [data-rule-option]:nth-child(3)" },
    { expect: ["#rule [data-rule-slot='when']", "the front door opens"] },
    { focused: "#rule [data-rule-slot='when']" },
    { expect: ["#rule [role='status']", "Waits for the front door"] },
    { click: "#rule [data-rule-slot='condition']" },
    { key: "ArrowDown" },
    { key: "Enter" },
    { expect: ["#rule [data-rule-slot='condition']", "nobody is home"] },
    { click: "#rule [data-rule-try]" },
    { expect: ["#rule [role='status']", "Stops here: someone is home"] },
  ],
});
