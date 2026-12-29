import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "IndexRail: Custom Styles",
  summary: "Quiet letters on a pill, the one of the section on top in full colour.",
  tags: ["index-rail"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["[data-index-letter='A']", "End"] }, { attr: ["[data-index-letter='Y']", "aria-current", "true"] }],
});
