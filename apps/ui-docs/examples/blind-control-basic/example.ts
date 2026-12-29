import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: Usage",
  summary: "Pull the rail up and down, drag sideways to tilt the slats. The light on the floor follows.",
  tags: ["blind-control"],
  status: "experimental",
  frame: { height: 500 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='blind-control-status']", "40% open"] },
    { click: "[data-slot='blind-control-stop']:nth-of-type(3)" },
    { expect: ["[data-slot='blind-control-status']", "Closed"] },
    { press: ["[data-slot='blind-control-input']", "ArrowUp"] },
    { expect: ["[data-slot='blind-control-status']", "10% open"] },
    { press: ["[data-slot='blind-control-input']", "End"] },
    { expect: ["[data-slot='blind-control-status']", "Open"] },
    { press: ["[data-slot='blind-control-input']", "ArrowRight"] },
    { attr: ["[data-slot='blind-control-tilt-input']", "aria-valuetext", "50%"] },
  ],
});
