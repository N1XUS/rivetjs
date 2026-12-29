import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnimatedNumber: Usage",
  summary: "A number whose digits roll to the next value; press fast and the wheels keep their momentum.",
  tags: ["animated-number", "button"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#seats", "98"] },
    { click: "[aria-label='Seven seats more']" },
    { expect: ["#seats", "105"] },
    { absent: "#seats [data-text-stage]" },
    { click: "[aria-label='Seven seats fewer']" },
    { matches: "#seats [data-text-stage][aria-hidden=true]" },
    { absent: "#seats [data-text-stage]" },
    { expect: ["#seats", "98"] },
  ],
});
