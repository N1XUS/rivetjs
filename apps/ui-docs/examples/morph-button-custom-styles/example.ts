import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: Tailwind CSS",
  summary: "A lower button with square corners in your colours. Words, loader and check follow its height.",
  tags: ["morph-button"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#deploy button" },
    { attr: ["#deploy", "data-status", "pending"] },
    { attr: ["#deploy", "data-status", "done"] },
    { attr: ["#deploy", "data-status", "idle"] },
  ],
});
