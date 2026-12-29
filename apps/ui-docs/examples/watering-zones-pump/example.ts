import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: A pump that needs rest",
  summary: "Move the two lines of the pump. With a dry well it does not come back: watering stops, and the line says where it went wrong.",
  tags: ["watering-zones", "device", "error"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-watering-knob='stopAt']", "aria-valuenow", "2.2"] },
    { press: ["[data-watering-knob='stopAt']", "ArrowUp"] },
    { attr: ["[data-watering-knob='stopAt']", "aria-valuenow", "2.3"] },
    { expect: [".watering-zones__line", "Stops at 2.3"] },
    { click: "#dry" },
    { attr: [".watering-zones__line", "data-bad", "true"] },
    { expect: [".watering-zones__go", "Try again"] },
    { click: ".watering-zones__go" },
    { expect: [".watering-zones__line", "Lawn, "] },
  ],
});
