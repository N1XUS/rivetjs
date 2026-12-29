import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SlideToConfirm: Custom Label",
  summary: "The price in bold, a picture behind the thumb. Your own content fades as one piece, plain words go letter by letter.",
  tags: ["slide-to-confirm"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='slide-to-confirm-label']", "Slide to pay $48"] },
    { swipe: ["[role='slider']", 400, 0] },
    { attr: ["[data-slot='slide-to-confirm']", "data-state", "done"] },
    { expect: ["[data-slot='slide-to-confirm-result']", "See you on Friday"] },
  ],
});
