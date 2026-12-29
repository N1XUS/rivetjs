import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TypingPresence: Usage",
  summary: "Two friends type at once. A bubble of dots grows into the message, or leaves when nothing was sent.",
  tags: ["typing-presence", "chat-message", "chat-conversation", "button"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#mia" },
    { attr: ["#m2 [data-slot='typing-presence']", "data-typing", ""] },
    { click: "#mia" },
    { expect: ["#m2", "We found a place by the water. Four beds, one very loud frog."] },
    { attr: ["#m2 [data-slot='typing-presence']", "data-typing", null] },
    { click: "#noor" },
    { attr: ["#m3 [data-slot='typing-presence']", "data-typing", ""] },
    { click: "#stop" },
    { absent: "#m3" },
    { absent: "[data-text-stage]" },
  ],
});
