import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CopyButton: Custom Icon and Words",
  summary: "A chain for a link, German words, and longer to read them.",
  tags: ["copy-button"],
  status: "experimental",
  frame: { height: 180 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#link" }, { expect: ["#link", "Kopiert"] }, { expect: ["#state", "copied"] }],
});
