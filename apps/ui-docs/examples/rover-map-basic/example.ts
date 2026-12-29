import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RoverMap: Basic",
  summary: "Press the rooms in the order you want them, then start.",
  tags: ["rover-map"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { click: "[data-home-map-part='kitchen']" },
    { attr: ["[data-home-map-part='kitchen']", "aria-label", "Kitchen, number 1"] },
    { expect: ["#rover", "1 room, about 6 min"] },
    { click: "#rover [data-slot='rover-map-start']" },
    { attr: ["#rover", "data-state", "run"] },
  ],
});
