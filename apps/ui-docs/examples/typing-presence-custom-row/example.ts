import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TypingPresence: Custom Row",
  summary: "Your own list item with a picture: `row` and `avatar` say what moves with the bubble.",
  tags: ["typing-presence"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#type" },
    { attr: ["#mia [data-slot=typing-presence]", "data-typing", ""] },
    { click: "#type" },
    { expect: ["#mia [data-slot=typing-presence-content]", "The soup is ready"] },
  ],
});
