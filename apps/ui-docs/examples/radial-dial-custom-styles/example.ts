import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Custom styles",
  summary: "Another size, another color, a disc with an edge: classes and variables.",
  tags: ["radial-dial"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["[data-slot='radial-dial-input']", "End"] }, { attr: ["[data-slot='radial-dial-input']", "aria-valuetext", "10 of 10"] }],
});
