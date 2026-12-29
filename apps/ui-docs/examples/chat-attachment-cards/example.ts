import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatAttachment: Cards",
  summary: "Larger files with their size, pictures as tiles.",
  tags: ["chat-attachment"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: [".chat-attachment-group", "471 KB"] }, { matches: ".chat-attachment[data-variant=media]" }],
});
