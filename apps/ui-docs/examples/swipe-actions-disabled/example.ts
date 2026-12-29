import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeActions: Disabled",
  summary: "The first row does not move. In the second one a single action is off.",
  tags: ["swipe-actions"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#sent p", -120, 0] },
    { attr: ["#sent", "data-open", null] },
    { swipe: ["#draft p", -120, 0] },
    { attr: ["#draft", "data-open", "end"] },
    { matches: "[aria-label='Send the draft']:disabled" },
  ],
});
