import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Modal: Invite someone",
  summary: "The dialog waits for the answer, says so when it fails, and becomes the new row when it worked.",
  tags: ["modal", "action-button"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot=switch-content]" },
    { click: "button:has-text('Invite')" },
    { matches: "[role=dialog] input[name=email]" },
    { click: "[data-slot=action-button]" },
    { attr: ["[data-slot=action-button]", "data-status", "pending"] },
    { key: "Escape" },
    { expect: ["[role=dialog] [role=alert]", "The invite was not sent"] },
    { attr: ["[data-slot=action-button]", "data-status", "failed"] },
    { click: "[data-slot=action-button]" },
    { absent: "[role=dialog]" },
    { expect: ["li:last-child", "ivo@example.com"] },
  ],
});
