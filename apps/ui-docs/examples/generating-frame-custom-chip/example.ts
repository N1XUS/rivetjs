import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GeneratingFrame: Custom Chip",
  summary: "A Cancel button beside our progress, an own icon when it stops.",
  tags: ["generating-frame"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot=generating-frame-chip]", "42%"] },
    { click: "#cancel" },
    { expect: ["[data-slot=generating-frame-error]", "Stopped at 42%"] },
    { click: "#resume" },
    { expect: ["[data-slot=generating-frame-chip]", "42%"] },
  ],
});
