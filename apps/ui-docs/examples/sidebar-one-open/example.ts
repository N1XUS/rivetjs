import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "One open at a time",
  summary: "A signal says which row shows its pages, so opening one folds the other away.",
  tags: ["sidebar", "tree", "controlled"],
  status: "experimental",
  frame: { height: 420, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#soo-guides [aria-expanded]", "aria-expanded", "true"] },
    { attr: ["#soo-reports [aria-expanded]", "aria-expanded", "false"] },
    { click: "#soo-reports [aria-expanded]" },
    { attr: ["#soo-reports [aria-expanded]", "aria-expanded", "true"] },
    { attr: ["#soo-guides [aria-expanded]", "aria-expanded", "false"] },
  ],
});
