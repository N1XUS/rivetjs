import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TicketStub: Usage",
  summary: "Pull the lower part from any corner. It gives way hole by hole, or goes back if you let go early.",
  tags: ["ticket-stub"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#ticket [data-ticket-part]", -10, 40] },
    { attr: ["#ticket", "data-state", "whole"] },
    { swipe: ["#ticket [data-ticket-part]", -20, 170] },
    { attr: ["#ticket", "data-state", "used"] },
    { expect: ["#ticket [data-ticket-status]", "Used"] },
    { click: "#again" },
    { attr: ["#ticket", "data-state", "whole"] },
    { press: ["#ticket [data-ticket-part]", "Enter"] },
    { attr: ["#ticket", "data-state", "used"] },
  ],
});
