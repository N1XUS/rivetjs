import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatTool: Controlled",
  summary: "The app opens and folds the card. A press on the card changes the same signal.",
  tags: ["chat-tool", "button"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#details" },
    { matches: "#invoice button[aria-expanded=true]" },
    { click: "#invoice button" },
    { matches: "#invoice button[aria-expanded=false]" },
  ],
});
