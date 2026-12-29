import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DataGrid: Rows that move",
  summary: "Rows go to their new places after a sort, an unfold, a delete and an undo. Press again half way: they turn around from where they are.",
  tags: ["data-grid", "motion"],
  status: "experimental",
  frame: { height: 480, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "tbody tr[data-key='o2'] button[data-rv-expand]" },
    { expect: ["tbody tr[data-key='o2-1']", "Filter papers"] },
    { click: "th[data-column=sum]" },
    { matches: "th[data-column=sum][aria-sort=ascending]" },
  ],
});
