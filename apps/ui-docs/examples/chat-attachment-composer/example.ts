import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatAttachment: Composer",
  summary: "Take a file away, add one, send: the files fly to their places over the message. The send button becomes stop and back.",
  tags: ["chat-attachment", "prompt-input", "message-flight"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: ".prompt-input__shell[data-chat-dropzone] [aria-label='Attach files']" },
    { click: "[aria-label='Remove Kitchen.jpg']" },
    { absent: ".prompt-input [data-flight-piece='Kitchen.jpg']" },
    { click: "[aria-label='Send message']" },
    { expect: [".chat-attachment-group", "Prices.xlsx"] },
    { absent: ".prompt-input .chat-attachment" },
    { click: "[aria-label='Stop generating']" },
    { expect: [".chat-conversation", "Stopped."] },
  ],
});
