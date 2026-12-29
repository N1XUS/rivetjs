import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CardDeck: Buttons on the Card",
  summary: "A counter over the pile, the buttons on the card that is on top, Undo in the header.",
  tags: ["card-deck", "button"],
  status: "experimental",
  frame: { height: 500 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#place", "1 of 3"] },
    { click: "[data-top] button:has-text('Keep')" },
    { expect: ["#place", "2 of 3"] },
    { attr: ["[data-key='lamp']", "data-top", ""] },
    { swipe: ["[data-deck-card][data-top]", 180, 0] },
    { expect: ["#place", "3 of 3"] },
    { click: "button:has-text('Undo')" },
    { expect: ["#place", "2 of 3"] },
  ],
});
