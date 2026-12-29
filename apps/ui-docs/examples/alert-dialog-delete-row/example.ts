import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AlertDialog: Delete a row",
  summary: "The question comes out of the bin, waits for the answer and goes away with the row.",
  tags: ["alert-dialog", "action-button"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "button[aria-label='Delete Field notes']" },
    { expect: ["[role=alertdialog]", "8 files go with it"] },
    { click: "[role=alertdialog] button:has-text('Keep it')" },
    { absent: "[role=alertdialog]" },
    { focused: "button[aria-label='Delete Field notes']" },
    { click: "button[aria-label='Delete Field notes']" },
    { click: "[data-slot=action-button]" },
    { attr: ["[data-slot=action-button]", "data-status", "pending"] },
    { absent: "[role=alertdialog]" },
    { absent: "[data-key=notes]" },
  ],
});
