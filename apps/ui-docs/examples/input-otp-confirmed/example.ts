import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "InputOTP: Checked and Confirmed",
  summary: "Type 111111, then 204318: a wrong code leaves the boxes, the right one becomes a result and lets go of the keyboard.",
  tags: ["input-otp"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["input[data-slot=input-otp]", "111111"] },
    { attr: ["input[data-slot=input-otp]", "data-pending", "true"] },
    { expect: ["#code-status", "That code does not match."] },
    { matches: "input[data-slot=input-otp][data-input-otp-placeholder-shown]" },
    { fill: ["input[data-slot=input-otp]", "204318"] },
    { expect: ["#code-status", "Payment confirmed"] },
    { expect: ["[data-slot=input-otp-result]", "204318"] },
    { matches: "input[data-slot=input-otp]:read-only" },
  ],
});
