import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Waveform: Tailwind CSS",
  summary: "Own colours, height and bar width by variable.",
  tags: ["waveform"],
  status: "experimental",
  frame: { height: 160 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot=waveform]" }, { attr: ["[data-slot=waveform-input]", "aria-valuetext", "1:09 of 2:18"] }],
});
