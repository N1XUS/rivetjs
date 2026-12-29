import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Veil: Clear Side",
  summary: "The clear side goes where the text is: top or bottom. Text over the whole field needs less intensity.",
  tags: ["veil", "card"],
  status: "experimental",
  frame: { height: 720 },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#top .veil", "data-fade", "top"] }, { attr: ["#bottom .veil", "data-fade", "bottom"] }, { matches: "#full .veil canvas" }],
});
