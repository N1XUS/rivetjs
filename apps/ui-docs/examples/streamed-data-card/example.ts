import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Streamed data: Card",
  summary: "A card filled field by field while the answer is written, with stop and a lost connection.",
  tags: ["streamed-data", "streaming-text", "card"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx", "src/ask.ts"],
  test: [{ click: "text=Plan the trip" }, { expect: ["h3", "Three days in Ghent"] }, { click: "text=Stop" }, { expect: ["button", "Plan the trip"] }],
});
