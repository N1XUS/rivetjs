import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TextSwap: Build your own",
  summary: "Set unit, distance, blur, scale, stagger and duration, play it, copy the recipe.",
  tags: ["text-swap", "slider", "segment", "copy-button", "card"],
  status: "experimental",
  frame: { height: 760 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#play" },
    { matches: "#stage [data-text-stage]" },
    { expect: ["#stage", "Platform 7, on time"] },
    { click: "[role=radio]:nth-of-type(2)" },
    { expect: ["#recipe", 'by: "word"'] },
    { click: "#play" },
    { expect: ["#stage", "Boarding closes soon"] },
    { absent: "#stage [data-text-stage]" },
  ],
});
