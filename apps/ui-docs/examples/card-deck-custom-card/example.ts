import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CardDeck: Custom Card",
  summary: "The picture loses its colour on the way to the left. More is shown when a card comes to the top.",
  tags: ["card-deck"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-top]", "Saturday, 6:10"] },
    { swipe: ["[data-deck-card][data-top]", -180, 0] },
    { expect: ["[data-top]", "Sunday, 18:45"] },
    { attr: ["[data-key='tide']", "data-top", ""] },
  ],
});
