import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldButton: Custom Styles",
  summary: "Square corners, other colours and a longer time.",
  tags: ["hold-button"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#erase", "data-hold-button", ""] }, { swipe: ["#erase", 0, 0, { hold: 2300 }] }, { attr: ["#erase", "data-state", "done"] }],
});
