import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TicketStub: Ask before the stamp",
  summary: "The stamp waits for the answer. Offline the stub comes back and says why.",
  tags: ["ticket-stub", "switch"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#ferry [data-ticket-part]", "Enter"] },
    { attr: ["#ferry", "data-state", "failed"] },
    { expect: ["#ferry [data-ticket-status]", "No connection. Your ticket is still good."] },
    { focused: "#ferry [data-ticket-part]" },
    { click: "[data-slot=switch-content]" },
    { press: ["#ferry [data-ticket-part]", "Enter"] },
    { attr: ["#ferry", "data-state", "used"] },
    { expect: ["#ferry [data-ticket-status]", "On board"] },
  ],
});
