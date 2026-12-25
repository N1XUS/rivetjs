import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "A garden",
  summary: "Watering and a mower on the same ground: the mower goes home when the water starts.",
  tags: ["watering-zones", "rover-map", "device"],
  status: "experimental",
  frame: { height: 700 },
  show: ["src/routes/index.tsx", "src/robot.ts", "src/home.ts"],
  test: [
    { click: "#mower .rover-map__go" },
    { attr: ["#mower", "data-state", "run"] },
    { click: "#water .watering-zones__go" },
    { expect: ["#water .watering-zones__line", "Front lawn, "] },
    { attr: ["#mower", "data-state", "idle"] },
  ],
});
