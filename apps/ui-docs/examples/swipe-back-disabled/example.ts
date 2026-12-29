import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SwipeBack: Disabled",
  summary: "Swiping is off while something is typed. The button still goes back.",
  tags: ["swipe-back"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#draft p", 240, 0] },
    { attr: ["#draft", "data-open", ""] },
    { click: "#draft [data-slot='swipe-back-button']" },
    { attr: ["#draft", "data-open", null] },
  ],
});
