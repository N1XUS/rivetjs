import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BarList: Period switch",
  summary: "Switch the period: rows move to their new rank, bars resize and values roll.",
  tags: ["bar-list", "segment", "animated-number", "card"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["li:first-child", "Osaka"] },
    { click: "[role=radio]:nth-of-type(3)" },
    { expect: ["li:first-child", "Nairobi"] },
    { expect: ["li:first-child", "1,890"] },
    { click: "[role=radio]:nth-of-type(2)" },
    { expect: ["li:first-child", "Lisbon"] },
    { expect: ["li:last-child", "Toronto"] },
  ],
});
