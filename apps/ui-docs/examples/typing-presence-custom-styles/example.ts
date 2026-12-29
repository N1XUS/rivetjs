import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TypingPresence: Tailwind CSS",
  summary: "A tinted bubble with one sharp corner.",
  tags: ["typing-presence"],
  status: "experimental",
  frame: { height: 200 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#send" }, { expect: ["[data-slot=typing-presence-content]", "On my way"] }],
});
