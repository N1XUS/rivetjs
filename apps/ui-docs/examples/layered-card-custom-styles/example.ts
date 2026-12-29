import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LayeredCard: Tailwind CSS",
  summary: "A dark card with smaller corners, without the arrow.",
  tags: ["layered-card"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot='layered-card-trigger']" }, { attr: ["[data-slot='layered-card']", "data-position", "full"] }],
});
