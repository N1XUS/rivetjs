import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "AnimatedNumber: Price calculator",
  summary: "Drag the seats, switch the billing: total, price per seat and saving roll to their new values.",
  tags: ["animated-number", "slider", "segment", "card"],
  status: "experimental",
  frame: { height: 440 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#total", "$132"] },
    { press: ["#team input", "ArrowRight"] },
    { expect: ["#total", "$143"] },
    { click: "[role=radio]:nth-of-type(2)" },
    { expect: ["#total", "$1,430"] },
    { absent: "#total [data-text-stage]" },
  ],
});
