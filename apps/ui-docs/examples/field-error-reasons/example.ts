import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "FieldError: Another Reason",
  summary: "Press Continue, then finish the address: the message turns into the next reason and leaves when all is well.",
  tags: ["field-error"],
  status: "experimental",
  frame: { height: 250, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "button[type=submit]" },
    { expect: ["[data-slot=field-error]", "Type your email"] },
    { fill: ["input", "ana@"] },
    { expect: ["[data-slot=field-error]", "The part after @ is missing"] },
    { fill: ["input", "ana@mail.com"] },
    { absent: "[data-slot=field-error]" },
  ],
});
