import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatTool: Custom styles",
  summary: "A border in place of the fill, and tighter corners.",
  tags: ["chat-tool"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#deploy.chat-tool" }, { matches: "#deploy button[aria-expanded=true]" }],
});
