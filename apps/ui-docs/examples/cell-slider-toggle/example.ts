import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CellSlider: On and off",
  summary: "A tap turns it off and back to where it was. Pull it anywhere: it moves from where it stands. The square puts the icon on top.",
  tags: ["cell-slider"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#fan" },
    { expect: ["#fan output", "Off"] },
    { click: "#fan" },
    { expect: ["#fan output", "40%"] },
    { press: ["#fan input", "ArrowRight"] },
    { expect: ["#fan output", "50%"] },
    { click: "#volume" },
    { expect: ["#volume output", "30%"] },
  ],
});
