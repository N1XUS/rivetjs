import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "FieldError: In Place of Help Text",
  summary: "The reason takes the place of the help text, so nothing below moves.",
  tags: ["field-error", "description"],
  status: "experimental",
  frame: { height: 250, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-slot=description]" },
    { click: "button[type=submit]" },
    { matches: "[data-slot=field-error]" },
    { fill: ["input", "green-house"] },
    { press: ["input", "Tab"] },
    { absent: "[data-slot=field-error]" },
  ],
});
