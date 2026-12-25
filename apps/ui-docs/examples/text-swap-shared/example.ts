import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TextSwap: Shared letters",
  summary: "Letters both words have travel to their new places. Type your own two words.",
  tags: ["text-swap", "text-field", "button"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#word", "Listen"] },
    { click: "#swap" },
    { matches: "#word [data-text-stage]" },
    { expect: ["#word", "Silent"] },
    { click: "#swap" },
    { click: "#swap" },
    { absent: "#word [data-text-stage]" },
    { expect: ["#word", "Silent"] },
  ],
});
