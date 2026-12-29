import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WaveTransition: Press anywhere",
  summary: "The whole photo is the button. The wave starts under your finger.",
  tags: ["wave-transition"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { name: ["#hike [data-slot=wave-transition-cover]", "Show the route"] },
    { attr: ["#hike [data-slot=wave-transition-cover]", "aria-pressed", "false"] },
    { click: "#hike [data-slot=wave-transition-cover]" },
    { attr: ["#hike [data-slot=wave-transition-to]", "inert", null] },
    { attr: ["#hike [data-slot=wave-transition-cover]", "aria-pressed", "true"] },
    { attr: ["#hike", "data-waving", null] },
    { press: ["#hike [data-slot=wave-transition-cover]", "Space"] },
    { attr: ["#hike [data-slot=wave-transition-to]", "inert", ""] },
  ],
});
