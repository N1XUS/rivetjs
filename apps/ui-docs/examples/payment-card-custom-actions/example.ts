import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "PaymentCard: Custom actions",
  summary: "A list in place of the buttons. The number can be copied as soon as it is shown.",
  tags: ["payment-card", "button"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#copy[data-disabled], #copy:disabled" },
    { click: "#show" },
    { expect: ["#show", "Hide the number"] },
    { matches: "#copy:not(:disabled)" },
    { click: "#show" },
    { expect: ["#show", "Show the number"] },
  ],
});
