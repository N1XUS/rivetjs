import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "InputGroup: Password Toggle",
  summary: "Press the eye: an edge runs along the field and uncovers the letters. The field keeps the focus.",
  tags: ["input-group"],
  status: "experimental",
  frame: { height: "sm" },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["input", "type", "password"] },
    { click: "button[aria-label='Show password']" },
    { attr: ["input", "type", "text"] },
    { click: "button[aria-label='Hide password']" },
    { attr: ["input", "type", "password"] },
  ],
});
