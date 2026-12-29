import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "IndexRail: Usage",
  summary: "Towns from A to Z. Run your thumb along the letters.",
  tags: ["index-rail"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["[data-index-letter='A']", 0, 500] },
    { matches: "[data-index-letter='Z'][tabindex='0']" },
    { attr: ["[data-slot='index-rail']", "data-open", null] },
    { press: ["[data-index-letter='Z']", "Home"] },
    { focused: "[data-index-letter='A']" },
    { key: "ArrowDown" },
    { focused: "[data-index-letter='B']" },
    { key: "Enter" },
    { focused: "[data-index-section='B']" },
  ],
});
