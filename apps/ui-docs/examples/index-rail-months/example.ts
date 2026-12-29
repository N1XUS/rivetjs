import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "IndexRail: Months of a page",
  summary: "The page scrolls. Labels are short, names are whole words, and the heading follows the thumb.",
  tags: ["index-rail", "animated-number"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["[data-index-letter='mar']", 0, 400] },
    { expect: ["#walked", "November"] },
    { expect: ["#walked", "38"] },
    { press: ["button[aria-label='November']", "Home"] },
    { focused: "button[aria-label='March']" },
    { expect: ["#walked", "March"] },
  ],
});
