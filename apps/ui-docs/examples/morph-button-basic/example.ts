import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: Usage",
  summary: "A button that shows how far the upload is, a tick, and then what was sent, with a way back.",
  tags: ["morph-button"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#send [data-slot='morph-button-idle']" },
    { attr: ["#send", "data-status", "pending"] },
    { attr: ["#send", "data-status", "done"] },
    { attr: ["#send", "data-status", "card"] },
    { expect: ["#send [role='status']", "Sent to Maya"] },
    { click: "#send >> text=Undo" },
    { attr: ["#send", "data-status", "idle"] },
    { focused: "#send [data-slot='morph-button-idle']" },
    { press: ["#send [data-slot='morph-button-idle']", "Enter"] },
    { attr: ["#send", "data-status", "pending"] },
    { attr: ["#send", "data-status", "card"] },
    { attr: ["#send", "data-moving", null] },
    { press: ["#send >> text=Undo", "Escape"] },
    { attr: ["#send", "data-status", "idle"] },
  ],
});
