import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SceneButton: Usage",
  summary: "Press a scene: the devices change one after another. Then move a slider by hand.",
  tags: ["scene-button", "device", "cell-slider"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#status", "All devices are online"] },
    { click: "#movie" },
    { attr: ["#movie", "aria-pressed", "true"] },
    { expect: ["#status [role='status']", "Movie night is on"] },
    { attr: ["#movie i:nth-of-type(4)", "data-state", "done"] },
    { press: ["#devices input >> nth=0", "ArrowRight"] },
    { attr: ["#movie", "aria-pressed", "false"] },
    { expect: ["#status [role='status']", "Changed by hand"] },
    { press: ["#devices input >> nth=0", "ArrowLeft"] },
    { attr: ["#movie", "aria-pressed", "true"] },
  ],
});
