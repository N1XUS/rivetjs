import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TypingPresence: Any content, any row",
  summary: "Without the chat components: a plain list, and an answer with a picture and a link in it.",
  tags: ["typing-presence", "button"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#answer", "data-typing", ""] },
    { click: "#finish" },
    { attr: ["#answer", "data-typing", null] },
    { expect: ["#answer", "Same lamp, new shade"] },
    { click: "#again" },
    { attr: ["#answer", "data-typing", ""] },
  ],
});
