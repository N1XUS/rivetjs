import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CardDeck: Tailwind CSS",
  summary: "Wider cards with small corners and a line, square buttons.",
  tags: ["card-deck"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: ".card-deck__card.border-2" }, { click: "button[aria-label='Agree']" }, { attr: ["[data-key='two']", "data-top", ""] }],
});
