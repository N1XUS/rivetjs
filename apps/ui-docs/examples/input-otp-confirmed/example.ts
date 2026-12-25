import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "InputOTP: Confirmed",
  summary: "A code that confirms a payment: a wrong one can be typed again, the right one becomes a result and lets go of the keyboard.",
  tags: ["input-otp"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["input[data-slot=input-otp]", "111111"] },
    { expect: ["#code-status", "That code does not match."] },
    { fill: ["input[data-slot=input-otp]", "204318"] },
    { expect: ["#code-status", "Payment confirmed"] },
    { attr: ["input[data-slot=input-otp]", "data-confirmed", "true"] },
    { matches: "input[data-slot=input-otp]:read-only" },
  ],
});
