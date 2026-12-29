import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RoverMap: Rooms in order",
  summary: "Press the rooms in the order you want them, then start. Leave a cable and it gets caught.",
  tags: ["rover-map", "device", "map"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/robot.ts", "src/home.ts"],
  test: [
    { attr: ["[data-home-map-part='living']", "aria-pressed", "true"] },
    { click: "[data-home-map-part='living']" },
    { attr: ["[data-home-map-part='living']", "aria-pressed", "false"] },
    { click: "[data-home-map-part='bath']" },
    { attr: ["[data-home-map-part='bath']", "aria-label", "Bathroom, number 2"] },
    { expect: [".rover-map__line", "2 rooms, about"] },
    { click: ".rover-map__go" },
    { attr: ["#rover", "data-state", "run"] },
    { click: "#cable" },
    { attr: ["#rover", "data-state", "caught"] },
    { expect: [".rover-map__line", "Caught on a cable"] },
    { click: ".rover-map__home" },
    { attr: ["#rover", "data-state", "idle"] },
  ],
});
