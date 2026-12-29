import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "OrderBook: Custom layout",
  summary: "The gap in percent between the sides, and a pause button with a word below. Without a head the book begins with its levels.",
  tags: ["order-book", "button"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#gap", "0.02 %"] }, { click: "#pause" }, { expect: ["#pause", "Go on"] }],
});
