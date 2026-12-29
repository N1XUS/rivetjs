import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Formats",
  summary: "A clock from 6 to 22, in quarters of an hour. The labels and the number are written by the app.",
  tags: ["radial-dial"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["[data-slot='radial-dial-input']", "ArrowUp"] }, { attr: ["[data-slot='radial-dial-input']", "aria-valuetext", "7:45 wake up"] }],
});
