import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CardDeck: Usage",
  summary: "Throw a card left or right, or use the buttons; undo brings it back the way it left.",
  tags: ["card-deck"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["[data-deck-card][data-top]", 180, 0] },
    { expect: ["#deck-status", "Pine forest walk saved"] },
    { attr: ["[data-key='swim']", "data-top", ""] },
    { swipe: ["[data-deck-card][data-top]", -180, 30] },
    { expect: ["#deck-status", "Evening swim skipped"] },
    { absent: "[data-key='walk']" },
    { click: "button[aria-label='Undo']" },
    { attr: ["[data-key='swim']", "data-top", ""] },
    { press: ["button[aria-label='Save']", "Enter"] },
    { expect: ["#deck-status", "Evening swim saved"] },
    { focused: "button[aria-label='Save']" },
    { expect: ["[data-slot='card-deck-status']", "Dunes at sunrise, 3 of 5"] },
  ],
});
