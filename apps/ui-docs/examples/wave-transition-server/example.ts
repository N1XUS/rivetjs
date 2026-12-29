import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WaveTransition: Wait for the server",
  summary: "The press springs back while the order is sent. The wave leaves the button once the server has answered.",
  tags: ["wave-transition", "border-beam", "button", "spinner"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#order-button" },
    { attr: ["#order-button", "data-pending", "true"] },
    { attr: ["#order [data-slot=wave-transition-from]", "inert", null] },
    { expect: ["#order-status", "The table is booked."] },
    { attr: ["#order [data-slot=wave-transition-to]", "inert", null] },
    { expect: ["#order-button", "Cancel the booking"] },
  ],
});
