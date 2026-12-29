import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GeneratingFrame: Tailwind CSS",
  summary: "Square corners, a darker paper, the status in the other corner.",
  tags: ["generating-frame"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=generating-frame-chip]", "Painting 60%"] },
    { click: "#finish" },
    { attr: ["[data-slot=generating-frame]", "data-state", "done"] },
    { expect: ["[data-slot=generating-frame-status]", "Painted"] },
  ],
});
