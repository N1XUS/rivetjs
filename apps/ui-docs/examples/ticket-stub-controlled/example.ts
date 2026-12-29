import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TicketStub: Controlled",
  summary: "A signal of the app holds it: the scanner at the door uses the ticket too.",
  tags: ["ticket-stub", "button"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#scan" },
    { attr: ["[data-ticket-stub]", "data-state", "used"] },
    { expect: ["#count", "1 guest inside"] },
    { click: "#scan" },
    { attr: ["[data-ticket-stub]", "data-state", "whole"] },
  ],
});
