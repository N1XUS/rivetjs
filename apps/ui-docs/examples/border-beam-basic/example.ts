import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BorderBeam: Usage",
  summary: "Put BorderBeam inside any box. It fills the box behind the content and takes its corner radius.",
  tags: ["border-beam", "card"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#deploy .effect__canvas canvas[data-rim]" }, { attr: ["#deploy .effect__canvas", "data-look", "dither"] }],
});
