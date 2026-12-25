import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RoverMap: Your colors and words",
  summary: "Another home, other colors, words in Ukrainian, and a robot that does not answer.",
  tags: ["rover-map", "i18n", "error"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: [".rover-map__line", "Оберіть кімнати"] },
    { click: "[data-home-map-part='kitchen']" },
    { expect: [".rover-map__line", "Кімнат: 1"] },
    { click: ".rover-map__go" },
    { attr: [".rover-map__go", "data-state", "asked"] },
    { attr: [".rover-map__go", "data-state", "unanswered"] },
    { expect: [".rover-map__line", "Робот не відповідає"] },
  ],
});
