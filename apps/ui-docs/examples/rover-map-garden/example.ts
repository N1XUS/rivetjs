import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RoverMap: Vacuum and mower",
  summary: "Two robots, one map. The camera goes from the rooms out into the garden.",
  tags: ["rover-map", "device", "map"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/robot.ts", "src/home.ts"],
  test: [
    { expect: [".rover-map__line", "Tap the rooms to clean"] },
    { click: "#rover [role='radio']:nth-of-type(2)" },
    { expect: [".rover-map__line", "1 lawn, about 9 min"] },
    { attr: ["[data-home-map-part='kitchen']", "data-away", ""] },
    { click: ".rover-map__go" },
    { attr: ["#rover", "data-state", "run"] },
    { click: ".rover-map__go" },
    { expect: [".rover-map__line", "Waits: Front lawn"] },
  ],
});
