import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Slider: Set from Outside",
  summary: "Buttons set the value: thumb and colour travel there, the digits of the output roll.",
  tags: ["slider"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#evening" },
    { expect: ["[data-slot=slider-output]", "25%"] },
    { click: "#work" },
    { expect: ["[data-slot=slider-output]", "100%"] },
    { absent: "[data-slot=slider-thumb][style*=translate\\:]" },
  ],
});
