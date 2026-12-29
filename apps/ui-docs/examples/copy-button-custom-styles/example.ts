import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CopyButton: Tailwind CSS",
  summary: "Its own colours at rest and after a copy.",
  tags: ["copy-button"],
  status: "experimental",
  frame: { height: 140 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#copy" }, { attr: ["#copy", "data-status", "copied"] }],
});
