import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatAttachment: Usage",
  summary: "A picture, a document, and a file with a remove button.",
  tags: ["chat-attachment"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: ".chat-attachment img" },
    { expect: [".chat-attachment-group", "Q3-report.pdf"] },
    { click: "#notes-file .chat-attachment__remove" },
    { absent: "#notes-file" },
  ],
});
