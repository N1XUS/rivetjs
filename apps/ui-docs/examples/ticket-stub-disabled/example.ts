import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TicketStub: Disabled",
  summary: "Not before the doors open: the stub cannot be pulled.",
  tags: ["ticket-stub"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-ticket-part]:disabled" }, { attr: ["[data-ticket-stub]", "data-state", "whole"] }],
});
