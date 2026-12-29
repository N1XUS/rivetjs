import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Select: Items From Data",
  summary: "Options drawn from a list that can change.",
  tags: ["select"],
  status: "experimental",
  frame: { height: 380 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot=select-trigger]" },
    { click: "[role=option][data-key=kyiv]" },
    { expect: ["[data-slot=select-value]", "Kyiv"] },
    { click: "#add" },
    { click: "[data-slot=select-trigger]" },
    { click: "[role=option][data-key=osaka]" },
    { expect: ["[data-slot=select-value]", "Osaka"] },
  ],
});
