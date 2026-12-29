import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TicketStub: State outside",
  summary: "The app names the state next to the ticket. The first try fails, and a button in the ticket gives a new one.",
  tags: ["ticket-stub", "chip", "button"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["[data-ticket-part]", "Enter"] },
    { expect: ["#state", "Checking"] },
    { expect: ["#state", "Refused"] },
    { expect: ["[data-ticket-status]", "Gate 3 is closed"] },
    { press: ["[data-ticket-part]", "Enter"] },
    { expect: ["#state", "Welcome aboard"] },
    { click: "#again" },
    { expect: ["#state", "Valid today"] },
  ],
});
