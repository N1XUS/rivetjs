import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SlideToConfirm: Colours and icons",
  summary: "Four colours, each with an icon of its own in the thumb.",
  tags: ["slide-to-confirm"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["[aria-label='Slide to answer']", 400, 0] },
    { attr: [".slide-to-confirm--success", "data-state", "done"] },
    { press: ["[aria-label='Slide to delete']", "ArrowRight"] },
    { attr: ["[aria-label='Slide to delete']", "aria-valuenow", "20"] },
    { key: "Tab" },
    { attr: ["[aria-label='Slide to delete']", "aria-valuenow", "0"] },
  ],
});
