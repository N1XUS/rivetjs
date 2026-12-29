import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectGrid: Tailwind CSS",
  summary: "Round pictures with more space between them and a mark in your colour.",
  tags: ["select-grid"],
  status: "experimental",
  frame: { height: 320, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-key='dune']" }, { attr: ["[data-key='dune']", "aria-pressed", "true"] }],
});
