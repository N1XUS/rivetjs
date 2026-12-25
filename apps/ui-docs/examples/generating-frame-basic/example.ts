import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GeneratingFrame: Usage",
  summary: "The field fills the box while the picture is drawn, then dissolves into it. Move the pointer over it to warm it up.",
  tags: ["generating-frame", "button"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#lake", "data-state", "generating"] },
    { matches: "#lake [role=progressbar][aria-valuenow]" },
    { attr: ["#lake", "data-state", "done"] },
    { absent: "#lake[style*=reveal]" },
    { expect: ["#lake [data-slot=generating-frame-status]", "Done"] },
    { click: "#lake-again" },
    { attr: ["#lake", "data-state", "generating"] },
    { attr: ["#lake", "data-state", "done"] },
  ],
});
