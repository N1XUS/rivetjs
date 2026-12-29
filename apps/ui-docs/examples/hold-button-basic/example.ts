import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldButton: Usage",
  summary: "A short press says what to do, a held one deletes the project.",
  tags: ["hold-button", "card", "empty-state"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#project .hold-button", 0, 0, { hold: 80 }] },
    { expect: ["#project [role=status]", "Hold to delete"] },
    { attr: ["#project .hold-button", "data-state", "hint"] },
    { swipe: ["#project .hold-button", 0, 0, { hold: 1300 }] },
    { expect: ["#project", "Harbour is gone"] },
    { click: "#project button:has-text('Restore')" },
    { matches: "#project .hold-button" },
  ],
});
