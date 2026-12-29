import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Streamed data: Email",
  summary: "The arguments of a tool as they are written. Send waits until the last field is finished.",
  tags: ["streamed-data", "streaming-text", "button"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx", "src/ask.ts"],
  test: [
    { matches: "button[disabled]" },
    { click: "text=Write it" },
    { matches: ".card__footer button:first-child:not([disabled])" },
    { click: ".card__footer button:first-child" },
    { expect: [".card__footer button", "Sent"] },
  ],
});
