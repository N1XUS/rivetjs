import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Disabled",
  summary: "While the machine runs the dial stands still.",
  tags: ["radial-dial"],
  status: "experimental",
  frame: { height: 470 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-slot='radial-dial']", "data-disabled", "true"] },
    { click: "#pause" },
    { attr: ["[data-slot='radial-dial']", "data-disabled", null] },
    { press: ["[data-slot='radial-dial-input']", "ArrowUp"] },
    { attr: ["[data-slot='radial-dial-input']", "aria-valuetext", "45 °C"] },
  ],
});
