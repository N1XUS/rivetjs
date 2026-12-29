import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChainOfThought: Agent trace streaming",
  summary: "It opens when the agent begins, counts the seconds, and folds by itself when the answer is found.",
  tags: ["chain-of-thought", "ai"],
  status: "experimental",
  frame: { height: 460, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: [".chain-of-thought__trigger", "aria-expanded", "false"] },
    { click: "button[data-slot='button']" },
    { attr: [".chain-of-thought__trigger", "aria-expanded", "true"] },
    { attr: [".chain-of-thought__step:nth-of-type(4)", "data-status", "complete"] },
    { expect: [".chain-of-thought__trigger", "Found two venues in"] },
    { attr: [".chain-of-thought__trigger", "aria-expanded", "false"] },
  ],
});
