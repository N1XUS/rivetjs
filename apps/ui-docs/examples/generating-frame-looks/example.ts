import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GeneratingFrame: Looks and colours",
  summary: "Dots, pixels and soft light in five palettes. The progress is unknown here, so the status has no percentage.",
  tags: ["generating-frame", "segment"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#stage [data-slot=generating-frame-field]", "data-look", "dither"] },
    { expect: ["#stage", "Composing the scene"] },
    { absent: "#stage [aria-valuenow]" },
    { click: "#look [role=radio]:nth-of-type(3)" },
    { attr: ["#stage [data-slot=generating-frame-field]", "data-look", "glow"] },
    { click: "[data-slot=switch-content]" },
    { attr: ["#stage", "data-state", "done"] },
  ],
});
