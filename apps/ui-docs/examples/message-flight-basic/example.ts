import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MessageFlight: Usage",
  summary: "A chat whose messages leave from where they were written: from the field, or from a suggested answer.",
  tags: ["message-flight", "prompt-input", "chat-conversation", "prompt-suggestion"],
  status: "experimental",
  frame: { height: 500 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#reply-1" },
    { expect: ["#crew", "Yes, five minutes"] },
    { fill: ["#crew-text", "Running"] },
    { press: ["#crew-text", "Enter"] },
    { expect: ["#crew", "Running"] },
    { absent: "[data-flight]" },
    { absent: "#crew .chat-message__bubble[style*=opacity]" },
  ],
});
