import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ApprovalCard: In a chat",
  summary: "The assistant asks inside the conversation and answers once the person has decided.",
  tags: ["approval-card", "chat-conversation"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { absent: "#chat-reply" },
    { click: "#invoices .approval-card__action--primary" },
    { matches: "#invoices[data-status=approved]" },
    { expect: ["#chat-reply", "38 reminders"] },
  ],
});
