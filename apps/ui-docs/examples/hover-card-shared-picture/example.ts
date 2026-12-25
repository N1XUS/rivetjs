import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoverCard: Shared Picture",
  summary: "The small portrait next to a name grows into the one on the card, and goes back into the text when the card closes.",
  tags: ["hover-card", "avatar"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    {
      hover: "#hc-shared [data-slot=hover-card-trigger]",
    },
    {
      matches: "[data-slot=hover-card-content] img",
    },
  ],
});
