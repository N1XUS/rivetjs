import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LayeredCard: Bar and refresh",
  summary: "Payments over a balance and its chart. Pull the card for new ones; when it is full, a slim bar keeps the balance in sight.",
  tags: ["layered-card", "scrub-chart"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx", "src/styles.css"],
  test: [
    { swipe: ["li:nth-child(2)", 0, 160, { hold: 200 }] },
    { attr: ["[data-slot='layered-card']", "data-refreshing", ""] },
    { expect: ["[role=status]", "Updated"] },
    { expect: ["li:nth-child(1)", "Repair café"] },
    { click: "[data-slot='layered-card-trigger']" },
    { attr: ["[data-slot='layered-card']", "data-full", ""] },
    { expect: ["[data-slot='layered-card-bar']", "4,213.60"] },
  ],
});
