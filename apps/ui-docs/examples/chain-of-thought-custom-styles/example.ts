import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChainOfThought: Custom styles",
  summary: "Smaller marks and quieter words, by a variable and classes.",
  tags: ["chain-of-thought"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#thought .run-mark" }, { click: "#thought button" }, { matches: "#thought button[aria-expanded=false]" }],
});
