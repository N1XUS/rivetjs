import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RuleSentence: Custom Runs",
  summary: "A mark in front of each run, and a way to do the failed one again.",
  tags: ["rule-sentence"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx", "src/rule.ts"],
  test: [
    { expect: ["#log li:nth-child(3)", "Floor lamp gave no answer"] },
    { click: "#log li:nth-child(3) button" },
    { expect: ["#log li:nth-child(3)", "2 lamps to 40 %"] },
    { absent: "#log li button" },
  ],
});
