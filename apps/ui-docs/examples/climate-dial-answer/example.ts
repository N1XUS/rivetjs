import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Slow thermostat",
  summary: "The first request is lost: the dial goes back to what is set, says so once and offers another try.",
  tags: ["climate-dial", "device"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='number-stepper-increment-button']" },
    { attr: ["#climate", "data-face", "asked"] },
    { attr: ["#climate", "data-face", "unanswered"] },
    { expect: ["[data-slot='climate-dial-status']", "No answer"] },
    { click: "[data-slot='climate-dial-retry']" },
    { attr: ["#climate", "data-face", "ok"] },
    { attr: ["#climate", "data-mode", "heat"] },
  ],
});
