import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CameraTile: Custom Actions",
  summary: "A siren beside the button to talk, and a list that jumps to what happened. Bars follow the voice.",
  tags: ["camera-tile"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx", "src/garden.ts"],
  test: [
    { click: "#events button:nth-of-type(1)" },
    { attr: ["#gate [data-camera-caption]", "data-shown", ""] },
    { expect: ["#seen", "A cat"] },
    { click: "#siren" },
    { attr: ["#siren", "aria-pressed", "true"] },
  ],
});
