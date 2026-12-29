import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnimatedNumber: Formats",
  summary: "Currency, percent, compact and unit formats in three languages, all driven by one value.",
  tags: ["animated-number", "segment", "button"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#revenue", "€13,209.54"] },
    { click: ".button--secondary" },
    { expect: ["#revenue", "€47,294.01"] },
    { click: "[role=radio]:nth-of-type(2)" },
    { expect: ["#revenue", "47.294,01"] },
  ],
});
