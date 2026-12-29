import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: In a form",
  summary: "The button sends the form, also with Enter in the field, and never twice.",
  tags: ["morph-button", "text-field", "form"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#invite button" },
    { attr: ["#invite", "data-status", "idle"] },
    { fill: ["#email", "maya@example.com"] },
    { press: ["#email", "Enter"] },
    { attr: ["#invite", "data-status", "pending"] },
    { expect: ["#sent", "Sent to maya@example.com"] },
    { attr: ["#invite", "data-status", "idle"] },
  ],
});
