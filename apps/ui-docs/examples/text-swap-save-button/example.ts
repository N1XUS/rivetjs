import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TextSwap: Save button",
  summary: "A form button that goes Save, Saving, Saved: one button, no layout jump.",
  tags: ["text-swap", "button", "text-field", "spinner"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#save", "Save"] },
    { click: "#save" },
    { expect: ["#save", "Saving"] },
    { expect: ["#save", "Saved"] },
    { expect: ["[role=status]", "Name saved"] },
    { absent: "[data-text-stage]" },
  ],
});
