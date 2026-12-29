import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WaveTransition: Looks, colours, pace",
  summary: "The same swap with dots, pixels, soft light and a look of your own, in five palettes and three speeds.",
  tags: ["wave-transition", "segment"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#look [role=radio]:nth-of-type(3)" },
    { click: "#track-button" },
    { expect: ["#track-button", "Pause"] },
    { attr: ["#track", "data-waving", null] },
    { click: "#look [role=radio]:nth-of-type(4)" },
    { click: "#track-button" },
    { expect: ["#track-button", "Play"] },
  ],
});
