import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Custom layout",
  summary: "A button of the app in the middle of the ring. It keeps its press, and turns the dial back.",
  tags: ["radial-dial"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#reset" },
    { attr: ["[data-slot='radial-dial-input']", "aria-valuetext", "0 dB"] },
    { attr: ["[data-slot='radial-dial']", "data-active", null] },
    { press: ["[data-slot='radial-dial-input']", "Home"] },
    { attr: ["[data-slot='radial-dial-input']", "aria-valuetext", "-12 dB"] },
  ],
});
