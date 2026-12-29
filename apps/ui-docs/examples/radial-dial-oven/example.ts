import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: One dial, two settings",
  summary: "An oven. The segment gives the dial another scale, and it turns to the other value.",
  tags: ["radial-dial", "segment", "card"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#oven input", "aria-valuetext", "180 °C"] },
    { swipe: ["#oven [data-at='15']", 50, 20] },
    { attr: ["#oven", "data-active", null] },
    { press: ["#oven input", "End"] },
    { expect: ["#plan", "250 °C for 40 minutes"] },
    { click: "#mode [role='radio']:has-text('Time')" },
    { attr: ["#oven input", "aria-valuetext", "40 minutes"] },
    { attr: ["#oven input", "max", "90"] },
    { press: ["#oven input", "ArrowDown"] },
    { expect: ["#plan", "250 °C for 39 minutes"] },
  ],
});
