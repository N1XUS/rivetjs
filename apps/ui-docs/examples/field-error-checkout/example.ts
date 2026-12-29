import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "FieldError: A Form With Several Fields",
  summary: "Press Pay: every field that is wrong says why, and the form makes room in one move.",
  tags: ["field-error", "form"],
  status: "experimental",
  frame: { height: 520, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "button[type=submit]" },
    { matches: "[data-slot=number-field] [data-slot=field-error]" },
    { fill: ["input[name=name]", "Ana Horvat"] },
    { press: ["input[name=name]", "Tab"] },
    { absent: "[data-slot=textfield] [data-slot=field-error]" },
  ],
});
