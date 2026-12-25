import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TypingPresence: A chat that answers",
  summary: "Your message flies out of the field, the dots appear, and the dots become the answer.",
  tags: ["typing-presence", "message-flight", "prompt-input", "chat-message", "chat-conversation"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["#text", "Is Saturday still good?"] },
    { press: ["#text", "Enter"] },
    { expect: ["#chat", "Is Saturday still good?"] },
    { matches: "#chat [data-slot='typing-presence'][data-typing]" },
    { expect: ["#chat", "Saturday at ten. I bring the drill, you bring breakfast."] },
    { absent: "#chat [data-slot='typing-presence'][data-typing]" },
  ],
});
