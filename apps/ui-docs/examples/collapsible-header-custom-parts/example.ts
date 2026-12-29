import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CollapsibleHeader: Custom Parts",
  summary: "Your own element fades with the header, a line above says when it is folded, and the title is an h2 with a link.",
  tags: ["collapsible-header"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#line h2 a[href='#line']" },
    { wheel: ["#line", 400] },
    { attr: ["#line header", "data-folded", ""] },
    { expect: ["#line-progress", "Folded"] },
  ],
});
