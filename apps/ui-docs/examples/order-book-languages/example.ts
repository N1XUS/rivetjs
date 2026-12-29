import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderBook: Another language",
  summary: "Numbers follow the language, the words are yours, and amounts have a unit.",
  tags: ["order-book"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["[data-book-level='ask 101.24']", "101,24"] }, { expect: ["[data-book-words]", "Spanne 0,02"] }],
});
