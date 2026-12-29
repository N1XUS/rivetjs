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
    { click: "[role=radio]:nth-of-type(2)" },
    { expect: ["#segment-pull-total", "9,417"] },
    { swipe: ["[role=radio][aria-checked=true]", -55, 0] },
    { matches: "[role=radio]:first-of-type[aria-checked=true]" },
    { expect: ["#segment-pull-total", "1,284"] },
  ],
});
