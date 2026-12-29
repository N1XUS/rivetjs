import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: Save, and a failure",
  summary: "The promise is rejected once: the button says why and tries again with the next press. Then the loader becomes the tick.",
  tags: ["morph-button", "text-field"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#save button" },
    { attr: ["#save", "data-status", "pending"] },
    { attr: ["#save", "data-status", "failed"] },
    { expect: ["#save [role='status']", "No connection. Your text is still here."] },
    { press: ["#save [data-slot='morph-button-idle']", "Enter"] },
    { attr: ["#save", "data-status", "done"] },
    { attr: ["#save", "data-status", "idle"] },
    { focused: "#save [data-slot='morph-button-idle']" },
  ],
});
