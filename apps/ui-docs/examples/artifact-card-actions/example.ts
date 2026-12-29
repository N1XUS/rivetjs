import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ArtifactCard: Own actions",
  summary: "Your icon, a button beside Close and content that knows whether the page is open.",
  tags: ["artifact-card", "copy-button"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: ".artifact-card__open" },
    { matches: "[data-artifact-surface][data-state=open]" },
    { click: ".artifact-card__actions [data-artifact-close]" },
    { matches: "[data-artifact-surface][data-state=closed]" },
  ],
});
