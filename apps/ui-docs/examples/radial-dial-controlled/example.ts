import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Controlled",
  summary: "The app holds the number and saves it when the dial has stopped.",
  tags: ["radial-dial"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#bright" },
    { expect: ["#said", "80, saved 30"] },
    { attr: ["[data-slot='radial-dial']", "data-active", null] },
    { press: ["[data-slot='radial-dial-input']", "End"] },
    { expect: ["#said", "100, saved 100"] },
  ],
});
