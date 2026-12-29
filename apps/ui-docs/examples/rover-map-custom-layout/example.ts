import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RoverMap: Custom Layout",
  summary: "The battery of each robot in the switch, a pet on the map, and a mode of yours in the row of buttons.",
  tags: ["rover-map"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { expect: [".rover-map__robots", "82%"] },
    { matches: "[data-slot='rover-map-marker'] svg" },
    { click: "#mode" },
    { expect: ["#mode", "Strong"] },
    { click: "#all" },
    { expect: ["#rover", "3 rooms"] },
    { attr: ["[data-home-map-part='hall']", "aria-pressed", "true"] },
  ],
});
