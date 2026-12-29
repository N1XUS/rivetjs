import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "FieldError: Custom Message",
  summary: "A function child gets everything that is wrong and draws it its own way.",
  tags: ["field-error"],
  status: "experimental",
  frame: { height: 250, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "button[type=submit]" }, { expect: ["[data-slot=field-error]", "Still missing: 8 characters, one capital letter, one digit"] }],
});
