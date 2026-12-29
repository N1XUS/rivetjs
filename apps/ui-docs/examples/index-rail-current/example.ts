import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "IndexRail: Current Section",
  summary: "The page knows which section is read, by scrolling or with the rail, and can jump to one.",
  tags: ["index-rail"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#shelf-now", "Section A"] },
    { attr: ["[data-index-letter='A']", "aria-current", "true"] },
    { press: ["[data-index-letter='A']", "End"] },
    { expect: ["#shelf-now", "Section Y"] },
    { attr: ["[data-index-letter='Y']", "aria-current", "true"] },
  ],
});
