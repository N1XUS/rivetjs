import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "WateringZones: In your language",
  summary: "Every word is a label, times follow the locale. Here in Ukrainian.",
  tags: ["watering-zones", "i18n"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: [".watering-zones__line", "Від 5:00 до"] },
    { click: ".watering-zones__gear" },
    { attr: [".watering-zones__gear", "aria-expanded", "true"] },
    { expect: ["#garden", "Між зонами"] },
    { click: "#garden .watering-zones__setting:nth-child(2) [slot='decrement']" },
    { expect: ["#garden", "Без паузи"] },
  ],
});
