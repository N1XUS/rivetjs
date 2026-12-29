import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Slider motion",
  summary: "With sliderMotion thumbs travel to a new place, the value stands beside the finger and the track gives at its end.",
  tags: ["slider", "css", "animation"],
  status: "experimental",
  frame: { height: "sm" },
  show: ["src/routes/index.tsx", "src/styles.css"],
  test: [{ click: "#full" }, { expect: ["#volume output", "100"] }, { press: ["#volume input", "Home"] }, { expect: ["#volume output", "0"] }],
});
