import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "IndexRail: Contacts",
  summary: "Contacts with a search field and swipe actions. The rail only has the letters that were found.",
  tags: ["index-rail", "search-field", "swipe-actions", "avatar"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["[data-index-letter='A']", 0, 700] },
    { matches: "[data-index-letter='Z'][tabindex='0']" },
    { fill: ["#contacts-search", "an"] },
    { absent: "[data-index-letter='L']" },
    { matches: "[data-index-letter='D']" },
    { press: ["[data-index-letter='A']", "End"] },
    { focused: "[data-index-letter='Z']" },
    { fill: ["#contacts-search", "xyz"] },
    { expect: ["#contacts", "Nobody"] },
  ],
});
