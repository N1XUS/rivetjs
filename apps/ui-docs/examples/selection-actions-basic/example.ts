import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectionActions: Usage",
  summary: "Press a sentence, or select any words, and choose what to do with them.",
  tags: ["selection-actions", "text-swap"],
  status: "experimental",
  frame: { height: 380 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: ".selection-actions__content p" },
    { matches: ".selection-actions__bar[data-state=open]" },
    { click: ".selection-actions__action" },
    { absent: ".selection-actions__bar[data-state=open]" },
  ],
});
