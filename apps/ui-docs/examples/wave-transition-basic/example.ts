import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WaveTransition: Usage",
  summary: "Press and hold the button to feel the pull, let go to release. Slide off the button to change your mind.",
  tags: ["wave-transition", "button"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#release [data-slot=wave-transition-to]", "inert", ""] },
    { click: "#release-button" },
    { expect: ["#release-button", "Start over"] },
    { attr: ["#release [data-slot=wave-transition-from]", "inert", ""] },
    { attr: ["#release [data-slot=wave-transition-to]", "inert", null] },
    { attr: ["#release", "data-waving", null] },
    { press: ["#release-button", "Enter"] },
    { expect: ["#release-button", "Release"] },
    { attr: ["#release [data-slot=wave-transition-from]", "inert", null] },
  ],
});
