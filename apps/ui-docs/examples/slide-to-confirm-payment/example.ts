import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SlideToConfirm: Paying a bill",
  summary: "A sheet with a bill and a tip. The first payment fails, the second one goes through and closes the sheet.",
  tags: ["slide-to-confirm", "sheet", "segment", "animated-number"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#bill-open" },
    { matches: "[data-slot=sheet-dialog]" },
    { click: "[role=radio]:has-text('15 %')" },
    { expect: ["#bill-total", "$55.20"] },
    { swipe: ["[data-slot=sheet-dialog] [role=slider]", 400, 0] },
    { name: ["[data-slot=sheet-dialog] [role=slider]", "No connection. Retry"] },
    { matches: "[data-slot=sheet-dialog] .slide-to-confirm[data-failed]" },
    { press: ["[data-slot=sheet-dialog] [role=slider]", "End"] },
    { key: "Enter" },
    { absent: "[data-slot=sheet-dialog]" },
    { expect: ["#bill-status", "Paid $55.20"] },
  ],
});
