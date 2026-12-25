import { defineExample } from "@rivetjs/docs-kit/define.ts";

// The pages are routes of this site: src/routes/demo/walks.
export default defineExample({
  title: "SwipeBack: Real routes",
  summary: "Every walk is a page with its own address. A swipe, the button and the browser's back button all go back in the history.",
  tags: ["swipe-back", "routing", "chip"],
  status: "experimental",
  frame: { height: 600, width: "phone", page: "/demo/walks/" },
  show: ["src/routes/demo/walks/_layout.tsx", "src/routes/demo/walks/[id].tsx", "src/routes/demo/walks/index.tsx"],
  test: [
    { click: "a[href$='/dune/']" },
    { attr: ["[data-swipe-back]", "data-open", ""] },
    { expect: ["[data-address]", "/demo/walks/dune/"] },
    { attr: ["[data-swipe-back]", "data-swiping", null] },
    { swipe: ["article img", 260, 0] },
    { attr: ["[data-swipe-back]", "data-open", null] },
    { expect: ["[data-address]", "/demo/walks/"] },
    { absent: "article" },
    { press: ["a[href$='/pine/']", "Enter"] },
    { expect: ["article h1", "Pine ridge"] },
    { press: ["[data-slot='swipe-back-button']", "Enter"] },
    { absent: "article" },
  ],
});
