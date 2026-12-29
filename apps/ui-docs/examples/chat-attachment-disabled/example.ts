import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatAttachment: Disabled",
  summary: "While files upload nothing more can be picked or dropped.",
  tags: ["chat-attachment"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#pick input[type=file]:disabled" }],
});
