import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EmojiReactionButton: Reactions Under a Message",
  summary: "Others react while you look: their counts roll, only your own emoji hops.",
  tags: ["emoji-reaction-button"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#reactions button:nth-child(2)" },
    { attr: ["#reactions button:nth-child(2)", "aria-pressed", "true"] },
    { expect: ["#reactions button:nth-child(2)", "5"] },
    { click: "#others" },
    { expect: ["#reactions button:nth-child(1)", "13"] },
  ],
});
