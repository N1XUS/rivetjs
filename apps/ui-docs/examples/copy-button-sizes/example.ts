import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CopyButton: Sizes and variants",
  summary: "Every size and variant of Button works, with and without a label.",
  tags: ["copy-button"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ click: ".button--primary" }, { attr: [".button--primary", "data-status", "copied"] }, { expect: [".button--primary", "Copied"] }],
});
