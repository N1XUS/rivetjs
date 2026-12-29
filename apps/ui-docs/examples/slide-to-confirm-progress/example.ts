import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SlideToConfirm: Progress",
  summary: "The lamp gets brighter with your finger, and the words behind the thumb count along.",
  tags: ["slide-to-confirm"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["[role='slider']", "End"] },
    { expect: ["#level", "100 %"] },
    { matches: "#lamp[style*='opacity: 1']" },
    { press: ["[role='slider']", "Home"] },
    { matches: "#lamp[style*='opacity: 0.3']" },
  ],
});
