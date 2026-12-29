import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "InputGroup: Password with a Word",
  summary: "A word in place of the eye. The field and its motion stay the same.",
  tags: ["input-group", "password"],
  status: "experimental",
  frame: { height: 180, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=input-group-password-toggle]", "Show"] },
    { click: "[data-slot=input-group-password-toggle]" },
    { expect: ["[data-slot=input-group-password-toggle]", "Hide"] },
    { attr: ["input", "type", "text"] },
  ],
});
