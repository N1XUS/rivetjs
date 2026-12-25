import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SelectGrid: Number of columns",
  summary: "Pinch, plus and minus keys, or your own buttons: the pictures move to their new places.",
  tags: ["select-grid", "button"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["[data-key='2']", 120, 0] },
    { attr: ["[data-key='3']", "aria-pressed", "true"] },
    { press: ["[data-key='1']", "+"] },
    { expect: ["#columns-now", "4 in a row"] },
    { key: "-" },
    { expect: ["#columns-now", "5 in a row"] },
    { click: "button[aria-label='Larger pictures']" },
    { click: "button[aria-label='Larger pictures']" },
    { expect: ["#columns-now", "3 in a row"] },
    { click: "button[aria-label='Smaller pictures']" },
    { expect: ["#columns-now", "4 in a row"] },
  ],
});
