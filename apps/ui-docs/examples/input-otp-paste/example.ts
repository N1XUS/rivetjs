import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "InputOTP: Pasted with a Dash",
  summary: "Copy the code from the message and paste it: the dash is left out.",
  tags: ["input-otp"],
  status: "experimental",
  frame: { height: 220, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "input[data-slot=input-otp][data-input-otp-placeholder-shown]" },
    { fill: ["input[data-slot=input-otp]", "482913"] },
    { expect: ["[data-slot=input-otp-group]", "482913"] },
  ],
});
