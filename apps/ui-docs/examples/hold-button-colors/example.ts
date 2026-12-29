import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldButton: Colours",
  summary: "Five colours. Publish waits for a promise before it answers.",
  tags: ["hold-button"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#holds .hold-button--success", 0, 0, { hold: 1300 }] },
    { attr: ["#holds .hold-button--success", "data-state", "busy"] },
    { expect: ["#holds-status", "The new version is live"] },
    { attr: ["#holds .hold-button--success", "data-state", "done"] },
    { swipe: ["#holds .hold-button--accent", 0, 0, { hold: 400 }] },
    { expect: ["#holds-status", "The new version is live"] },
    { press: ["#holds .hold-button--default", "Enter"] },
    { attr: ["#holds .hold-button--default", "data-state", "hint"] },
  ],
});
