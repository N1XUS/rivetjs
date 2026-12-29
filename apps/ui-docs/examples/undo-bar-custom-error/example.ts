import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "UndoBar: Custom Error",
  summary: "The first try fails. The message has the reason of the server and buttons of its own.",
  tags: ["undo-bar", "button"],
  status: "experimental",
  frame: { height: 220, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Delete Tax letters']" },
    { attr: ["#tax", "data-state", "failed"] },
    { expect: ["#tax [data-slot='undo-bar-error']", "Somebody has it open."] },
    { click: "button:has-text('Keep it')" },
    { attr: ["#tax", "data-state", "idle"] },
    { click: "[aria-label='Delete Tax letters']" },
    { attr: ["#tax", "data-state", "gone"] },
  ],
});
