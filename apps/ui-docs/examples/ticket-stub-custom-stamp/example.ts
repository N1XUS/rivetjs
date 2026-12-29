import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TicketStub: Custom stamp",
  summary: "A round stamp with an icon and the date. It lands like ours.",
  tags: ["ticket-stub"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["[data-ticket-part]", "Enter"] }, { attr: ["[data-ticket-stub]", "data-state", "used"] }, { expect: ["[data-ticket-stamp]", "14 June"] }],
});
