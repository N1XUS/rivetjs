import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: Controlled",
  summary: "Other parts of the page read and change the same evening. It is saved when the finger lifts.",
  tags: ["watering-zones"],
  status: "experimental",
  frame: { height: 420, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#saved", "Not changed"] },
    { click: "#dry" },
    { attr: ["[data-watering-row='lawn']", "aria-valuetext", "18 min"] },
    { expect: ["#saved", "Saved: season 150%"] },
    { press: ["[data-watering-row='beds']", "End"] },
    { attr: ["[data-watering-row='beds']", "aria-valuenow", "40"] },
    { expect: ["#saved", "Beds 40 min"] },
  ],
});
