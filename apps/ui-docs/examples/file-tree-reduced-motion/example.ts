import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "FileTree: Reduced Motion",
  summary: "reduceMotion turns off all motion of the tree: rows, chevron, colours. It works the same.",
  tags: ["file-tree"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    {
      attr: ["#ft-reduced-motion [role=treegrid]", "data-reduce-motion", "true"],
    },
    {
      click: "#ft-reduced-motion [role=row][data-key=routes] [slot=chevron]",
    },
    {
      matches: "#ft-reduced-motion [role=row][data-key=home]",
    },
  ],
});
