import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Segment: Pull",
  summary: "The mark can be pulled along the items; the choice is made on release.",
  tags: ["segment", "touch"],
  status: "experimental",
  frame: { height: "xs" },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#segment-pull-total", "1,284"] },
    { swipe: ["[role=radio][aria-checked=true]", 55, 0] },
    { matches: "[role=radio]:nth-of-type(2)[aria-checked=true]" },
    { click: "[role=radio]:first-of-type" },
    { expect: ["#segment-pull-total", "1,284"] },
  ],
});
