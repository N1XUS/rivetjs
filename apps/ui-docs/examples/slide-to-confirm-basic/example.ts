import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SlideToConfirm: Usage",
  summary: "Slide to the end, wait for the answer, start again.",
  tags: ["slide-to-confirm"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#slide-basic [role=slider]", 120, 0] },
    { expect: ["#slide-basic-status", "The door is locked"] },
    { swipe: ["#slide-basic [role=slider]", 400, 0] },
    { attr: ["#slide-basic .slide-to-confirm", "data-state", "done"] },
    { expect: ["#slide-basic-status", "The door is open"] },
    { attr: ["#slide-basic .slide-to-confirm", "data-state", null] },
    { press: ["#slide-basic [role=slider]", "End"] },
    { attr: ["#slide-basic [role=slider]", "aria-valuenow", "100"] },
    { key: "Enter" },
    { attr: ["#slide-basic .slide-to-confirm", "data-state", "done"] },
  ],
});
