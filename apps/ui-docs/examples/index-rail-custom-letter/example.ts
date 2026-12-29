import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "IndexRail: Custom Letter",
  summary: "A star for the favourites in place of a letter.",
  tags: ["index-rail"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-index-letter='favourites'] svg" },
    { attr: ["[data-index-letter='favourites']", "aria-label", "Favourites"] },
    { press: ["[data-index-letter='favourites']", "ArrowDown"] },
    { focused: "[data-index-letter='A']" },
  ],
});
