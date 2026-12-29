import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChainOfThought: Controlled",
  summary: "One button opens the thoughts of both answers. Each still opens by itself.",
  tags: ["chain-of-thought", "button"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#all" }, { matches: "#one button[aria-expanded=true]" }, { matches: "#two button[aria-expanded=true]" }],
});
