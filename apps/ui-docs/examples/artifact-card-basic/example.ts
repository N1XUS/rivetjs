import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ArtifactCard: Usage",
  summary: "A document in an answer. Press it and the card becomes the page.",
  tags: ["artifact-card"],
  status: "experimental",
  frame: { height: 580 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: ".artifact-card__open" },
    { expect: [".artifact-card__body", "Two weeks before"] },
    { press: [".artifact-card__close", "Escape"] },
    { absent: ".artifact-card__body" },
  ],
});
