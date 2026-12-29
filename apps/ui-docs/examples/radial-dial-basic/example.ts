import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RadialDial: Usage",
  summary: "Turn the ring, tap a mark, or use the arrow keys.",
  tags: ["radial-dial"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [{ press: ["[data-slot='radial-dial-input']", "End"] }, { attr: ["[data-slot='radial-dial-input']", "aria-valuetext", "60 minutes"] }],
});
