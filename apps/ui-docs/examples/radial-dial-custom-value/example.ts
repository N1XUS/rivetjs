import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Custom value",
  summary: "Minutes as hours and minutes, and the time it is over. It follows the finger as our digits do.",
  tags: ["radial-dial"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#length", "1 h 30"] },
    { press: ["[data-slot='radial-dial-input']", "End"] },
    { expect: ["#length", "4 h 00"] },
    { expect: ["#over", "over at 23:00"] },
  ],
});
