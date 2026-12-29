import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "StreamingText: Custom styles",
  summary: "Large serif letters at an easy pace, without the line at the end.",
  tags: ["streaming-text", "button"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#write" }, { matches: "#quote .streaming-text__character[data-new]" }],
});
