import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Veil: Hero",
  summary: "A hero with a heading and a button. The start side stays clear, so the text stays easy to read.",
  tags: ["veil", "button"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "#hero .veil[data-look=glow] canvas" },
    { hover: "#hero h1" },
    { attr: ["#hero .veil", "data-fade", "start"] },
    { click: "#pause" },
    { attr: ["#hero .veil", "data-paused", "true"] },
  ],
});
