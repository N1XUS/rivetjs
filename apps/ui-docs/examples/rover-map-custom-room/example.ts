import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RoverMap: Custom Room",
  summary: "How dirty a room is, next to its name. The number grows out of it as before.",
  tags: ["rover-map"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { expect: ["[data-home-map-part='kitchen']", "Kitchen"] },
    { click: "[data-home-map-part='kitchen']" },
    { attr: ["[data-home-map-part='kitchen']", "aria-pressed", "true"] },
    { matches: "[data-home-map-part='kitchen'] svg" },
  ],
});
