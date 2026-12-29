import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BarList: Links and icons",
  summary: "Each row opens a report. The rows are written as parts, so they can hold an icon.",
  tags: ["bar-list"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["a[href='#phones']", "58%"] }, { matches: "a[href='#tvs'] svg" }],
});
