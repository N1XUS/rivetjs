import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ArtifactCard: Over the window",
  summary: "Without a frame the page takes the whole window. Opened by a button of yours.",
  tags: ["artifact-card", "button"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "text=Read it" },
    { matches: "[data-artifact-surface][data-state=open]" },
    { key: "Escape" },
    { matches: "[data-artifact-surface][data-state=closed]" },
  ],
});
