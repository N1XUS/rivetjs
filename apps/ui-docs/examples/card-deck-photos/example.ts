import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CardDeck: Undo from outside",
  summary: "Sort product shots into keep and bin; the toast writes the same state and the shot flies back.",
  tags: ["card-deck", "toast", "progress-bar"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["[data-deck-card][data-top]", -170, 0] },
    { expect: ["[data-slot='toast-region']", "Mug"] },
    { expect: ["#photos-left", "5 left"] },
    { click: "[data-slot='toast-region'] button:has-text('Undo')" },
    { attr: ["[data-key='mug']", "data-top", ""] },
    { expect: ["#photos-left", "6 left"] },
    { press: ["button[aria-label='Keep']", "Enter"] },
    { attr: ["[data-key='lamp']", "data-top", ""] },
  ],
});
