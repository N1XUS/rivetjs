import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "InputOTP: Own Icon in the Result",
  summary: "Groups, larger letters and an open lock in place of the tick. The result takes the letters and corners of the boxes.",
  tags: ["input-otp"],
  status: "experimental",
  frame: { height: 200, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["input[data-slot=input-otp]", "7421"] },
    { expect: ["[data-slot=input-otp-result]", "7421"] },
    { matches: "[data-slot=input-otp-result] svg" },
  ],
});
