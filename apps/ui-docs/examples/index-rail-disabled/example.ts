import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "IndexRail: Disabled",
  summary: "The rail is dimmed and takes no press, the list still scrolls.",
  tags: ["index-rail"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["[data-slot='index-rail']", "data-disabled", ""] }, { matches: "[data-index-letter='A']:disabled" }],
});
