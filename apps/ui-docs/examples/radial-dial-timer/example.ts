import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Usage",
  summary: "A timer. Turn it, start it, and it counts back to zero. A minute takes a second here.",
  tags: ["radial-dial", "button"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#timer [data-at='30']", 90, 20] },
    { attr: ["#timer", "data-active", null] },
    { press: ["#timer input", "Home"] },
    { attr: ["#timer input", "aria-valuetext", "0 minutes"] },
    { press: ["#timer input", "ArrowRight"] },
    { press: ["#timer input", "ArrowUp"] },
    { attr: ["#timer input", "aria-valuetext", "2 minutes"] },
    { click: "#toggle" },
    { expect: ["#state", "Time is up"] },
    { attr: ["#timer input", "aria-valuetext", "0 minutes"] },
    { click: "#presets button:has-text('25')" },
    { attr: ["#timer input", "aria-valuetext", "25 minutes"] },
  ],
});
