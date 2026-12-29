import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectionActions: Ask in a chat",
  summary: "A sentence of an answer goes into the message field as a quote.",
  tags: ["selection-actions", "prompt-input", "swipe-reply", "markdown"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: ".selection-actions__content li" },
    { click: ".selection-actions__action" },
    { expect: [".swipe-reply__quote", "The crossing takes two and a half hours."] },
  ],
});
