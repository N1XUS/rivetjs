import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Effects: attach to any element",
  summary: "drawEffect draws the beam in a plain layer div. The same call with new options updates it.",
  tags: ["cdk", "effects", "canvas"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#layer", "data-look", "dither"] },
    { click: "#finish" },
    { expect: ["#state", "All 312 photos are uploaded."] },
    { click: "#again" },
    { expect: ["#state", "Uploading 312 photos…"] },
  ],
});
