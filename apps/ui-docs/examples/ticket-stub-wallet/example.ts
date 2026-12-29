import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TicketStub: A strip of drinks",
  summary: "Three vouchers, one used last night. The server already draws it torn.",
  tags: ["ticket-stub", "chip"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#tea", "data-state", "used"] },
    { expect: ["#left", "2 left"] },
    { press: ["#coffee [data-ticket-part]", "Enter"] },
    { expect: ["#left", "1 left"] },
    { swipe: ["#juice [data-ticket-part]", 20, 170] },
    { expect: ["#left", "None left"] },
  ],
});
