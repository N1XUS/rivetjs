import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CardDeck: Other Languages",
  summary: "What a screen reader hears after each card is yours, like the names of the buttons.",
  tags: ["card-deck"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='card-deck-status']", "Suppe, 1 von 3"] },
    { click: "button[aria-label='Merken']" },
    { expect: ["[data-slot='card-deck-status']", "Nudeln, 2 von 3"] },
  ],
});
