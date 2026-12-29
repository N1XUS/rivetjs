import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Sizes",
  summary: "288 and 208 px. Everything in the dial scales with it.",
  tags: ["radial-dial"],
  status: "experimental",
  frame: { height: 620, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["#small input", "Home"] }, { attr: ["#small input", "aria-valuetext", "0 minutes"] }],
});
