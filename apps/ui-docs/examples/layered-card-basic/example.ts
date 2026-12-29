import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LayeredCard: Basic",
  summary: "Days of a trip over a picture that stays. Scroll it up, or tap the picture to see all of it.",
  tags: ["layered-card"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx", "src/styles.css"],
  test: [
    { click: "[data-slot='layered-card-trigger']" },
    { matches: "[data-slot='layered-card'][data-position='full'][data-full]" },
    { click: "[data-slot='layered-card-trigger']" },
    { attr: ["[data-slot='layered-card']", "data-position", "rest"] },
    { click: ".trip-name" },
    { attr: ["[data-slot='layered-card']", "data-position", "back"] },
    { click: "[data-slot='layered-card-close']" },
    { attr: ["[data-slot='layered-card']", "data-position", "rest"] },
  ],
});
