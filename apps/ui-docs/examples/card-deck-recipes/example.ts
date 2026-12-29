import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CardDeck: Plan the week",
  summary: "Pick recipes for the week: every yes joins the list, the empty pile says what is planned and starts again.",
  tags: ["card-deck", "chip", "button"],
  status: "experimental",
  frame: { height: 660 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["[data-deck-card][data-top]", 170, -20] },
    { expect: ["#week", "Avocado toast"] },
    { swipe: ["[data-deck-card][data-top]", -170, 0] },
    { swipe: ["[data-deck-card][data-top]", 170, 0] },
    { expect: ["#week", "Cocoa and rusks"] },
    { click: "button[aria-label='Undo']" },
    { attr: ["[data-key='cocoa']", "data-top", ""] },
    { click: "button[aria-label='Not this week']" },
    { click: "button[aria-label='Plan it']" },
    { expect: ["[data-slot='card-deck-empty']", "2 breakfasts planned"] },
    { click: "button:has-text('Start again')" },
    { attr: ["[data-key='toast']", "data-top", ""] },
    { expect: ["#week", "Nothing planned yet"] },
  ],
});
