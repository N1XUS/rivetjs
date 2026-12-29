import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SlideToConfirm: Tailwind CSS",
  summary: "A lower bar in your colours. The thumb follows the height.",
  tags: ["slide-to-confirm"],
  status: "experimental",
  frame: { height: 160 },
  show: ["src/routes/index.tsx"],
  test: [{ swipe: ["[role='slider']", 400, 0] }, { attr: ["[data-slot='slide-to-confirm']", "data-state", "done"] }],
});
