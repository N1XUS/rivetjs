import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatAttachment: Custom styles",
  summary: "Outlined chips with small corners.",
  tags: ["chat-attachment"],
  status: "experimental",
  frame: { height: 180 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#files .chat-attachment" }],
});
