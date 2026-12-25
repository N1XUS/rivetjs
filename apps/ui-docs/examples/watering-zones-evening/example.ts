import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: An evening",
  summary: "Drag a lane for more minutes, press a zone for its settings, then start. Here a second is a minute of the garden.",
  tags: ["watering-zones", "device", "drag"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { attr: ["[data-watering-row='back']", "aria-valuenow", "12"] },
    { press: ["[data-watering-row='back']", "ArrowRight"] },
    { attr: ["[data-watering-row='back']", "aria-valuenow", "13"] },
    { expect: ["#garden", "Back lawn: 13 min"] },
    { swipe: ["[data-watering-row='beds']", 40, 4] },
    { expect: ["#garden", "Beds: "] },
    { click: "[data-home-map-part='orchard']" },
    { attr: ["[data-home-map-part='orchard']", "aria-expanded", "true"] },
    { expect: ["#garden", "Then soaks"] },
    { key: "Escape" },
    { attr: ["[data-home-map-part='orchard']", "aria-expanded", "false"] },
    { click: ".watering-zones__go" },
    { expect: [".watering-zones__line", "Back lawn, "] },
    { click: ".watering-zones__go" },
    { expect: [".watering-zones__line", "Stopped after"] },
  ],
});
