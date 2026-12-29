import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "FieldError: Without Motion",
  summary: "The message is there and gone at once, and the field does not nudge.",
  tags: ["field-error"],
  status: "experimental",
  frame: { height: 250, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "button[type=submit]" }, { matches: "[data-slot=field-error]" }],
});
