import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CardDeck: Disabled",
  summary: "The second day of a plan: two cards are gone already, and nothing moves until it is unlocked.",
  tags: ["card-deck", "switch"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-key='curry']", "data-top", ""] },
    { swipe: ["[data-deck-card][data-top]", 180, 0] },
    { attr: ["[data-key='curry']", "data-top", ""] },
    { attr: ["button[aria-label='Undo']", "aria-disabled", "true"] },
    { click: "[data-slot='switch']" },
    { click: "button[aria-label='Undo']" },
    { attr: ["[data-key='pasta']", "data-top", ""] },
  ],
});
