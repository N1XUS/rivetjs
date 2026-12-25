import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ColorArea: Several colors",
  summary:
    "Three colors of a gradient on one ColorArea with a line through them; one color puts the other dots to rest inside it; presets make the dots glide.",
  tags: ["color-area", "gradient", "segment"],
  status: "experimental",
  frame: { height: 480, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { absent: "[data-slot=color-area-thumb][data-merged]" },
    { click: "button:has-text('Lagoon')" },
    { matches: "[data-preview][style*='102, 255, 209']" },
    { press: ["[data-slot=color-area-thumb] input >> nth=0", "ArrowRight"] },
    { matches: "[data-slot=color-area-thumb][data-focus-visible=true]" },
    { click: "[role=radio]:has-text('One color')" },
    { matches: "[data-slot=color-area-thumb][data-merged] ~ [data-slot=color-area-thumb]:not([data-merged]) ~ [data-slot=color-area-thumb][data-merged]" },
  ],
});
