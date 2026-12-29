import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LayeredCard: Custom Title",
  summary: "A button beside the title, and one in the picture that opens the card.",
  tags: ["layered-card", "button"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#all" },
    { attr: ["[data-slot='layered-card']", "data-position", "full"] },
    { attr: ["[data-slot='layered-card']", "data-full", ""] },
    { click: "[aria-label='Add a day']" },
    { expect: ["#days", "Day 4"] },
    { attr: ["[data-slot='layered-card']", "data-position", "full"] },
    { click: "[data-slot='layered-card-trigger']" },
    { attr: ["[data-slot='layered-card']", "data-position", "rest"] },
  ],
});
