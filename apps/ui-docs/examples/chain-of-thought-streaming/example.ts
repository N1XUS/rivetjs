import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChainOfThought: Streaming",
  summary: "Each label comes letter by letter. `isAutoFolding={false}` keeps the steps open at the end.",
  tags: ["chain-of-thought"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#cot-run" },
    { matches: ".chain-of-thought[data-streaming]" },
    { expect: [".chain-of-thought__steps", "Pick the best option"] },
    { expect: [".chain-of-thought__trigger", "Thought for"] },
  ],
});
