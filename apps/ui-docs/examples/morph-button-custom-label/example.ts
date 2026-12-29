import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: Custom Label and Icons",
  summary: "A price in bold, a lock before it, and icons of the app for the answer and for another try.",
  tags: ["morph-button"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#pay button" },
    { attr: ["#pay", "data-status", "failed"] },
    { expect: ["#pay [data-slot='morph-button-error']", "Your card was declined. Use another card"] },
    { expect: ["#pay [role='status']", "Your card was declined."] },
    { click: "#pay button" },
    { attr: ["#pay", "data-status", "done"] },
    { attr: ["#pay", "data-status", "idle"] },
    { expect: ["#pay button", "Pay $24.00"] },
  ],
});
