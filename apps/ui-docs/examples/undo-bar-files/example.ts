import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "UndoBar: Usage",
  summary: "Delete a folder and it folds up where it was. Take it back within five seconds, or point at the bar to stop the clock.",
  tags: ["undo-bar"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Delete Harbour photos']" },
    { attr: ["#harbour", "data-state", "pending"] },
    { click: "#harbour [data-slot='undo-bar-undo']" },
    { attr: ["#harbour", "data-state", "idle"] },
    { press: ["[aria-label='Delete Tax letters']", "Enter"] },
    { focused: "#tax [data-slot='undo-bar-undo']" },
    { attr: ["#tax", "data-state", "pending"] },
    { press: ["#tax [data-slot='undo-bar-undo']", "Enter"] },
    { focused: "[aria-label='Delete Tax letters']" },
  ],
});
