import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Calendar: Years from outside",
  summary: "A button of the app opens the list of years.",
  tags: ["calendar"],
  status: "experimental",
  frame: { height: 400, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot=button]" }, { matches: "[data-slot=calendar-year-picker-grid][data-open=true]" }],
});
