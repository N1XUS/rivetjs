import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Custom icon",
  summary: "A radiator and a fan in place of the flame and the snowflake.",
  tags: ["climate-dial"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot='number-stepper-increment-button']" }, { expect: ["[data-slot='climate-dial-status']", "Warming up"] }],
});
