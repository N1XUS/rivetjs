import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LayeredCard: Custom Ring and Bar",
  summary: "A drop that fills while you pull, and a button in the bar that lets the full card down.",
  tags: ["layered-card"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='layered-card-trigger']" },
    { attr: ["[data-slot='layered-card']", "data-full", ""] },
    { click: "[data-slot='layered-card-bar'] button" },
    { attr: ["[data-slot='layered-card']", "data-position", "rest"] },
    { swipe: ["li:nth-child(1)", 0, 160, { hold: 200 }] },
    { attr: ["[data-slot='layered-card']", "data-refreshing", ""] },
    { expect: ["[role=status]", "Read just now"] },
  ],
});
