import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Controlled",
  summary: "The app holds the number. onChange comes with every step of the handle, onChangeEnd when it has stopped.",
  tags: ["climate-dial"],
  status: "experimental",
  frame: { height: 580, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#eco" }, { expect: ["#said", "17°"] }, { click: "[data-slot='number-stepper-increment-button']" }, { expect: ["#said", "17.5°, saved"] }],
});
