import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LayeredCard: Move it from your code",
  summary: "One signal holds the position. Two buttons and the picture write to it, and the card folds to its title instead of leaving.",
  tags: ["layered-card"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx", "src/styles.css"],
  test: [
    { click: "#look" },
    { attr: ["[data-slot='layered-card']", "data-position", "back"] },
    { expect: ["#look", "Show details"] },
    { click: "[data-slot='layered-card-trigger']" },
    { attr: ["[data-slot='layered-card']", "data-position", "rest"] },
    { swipe: ["#sizes", 0, -160] },
    { attr: ["[data-slot='layered-card']", "data-position", "full"] },
  ],
});
