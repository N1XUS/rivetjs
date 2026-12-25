import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GeneratingFrame: Error and retry",
  summary: "The first try stops at 40 percent. The field calms down, the reason shows, and the retry carries on.",
  tags: ["generating-frame", "button"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#poster", "data-state", "error"] },
    { expect: ["#poster [role=alert]", "The drawing service is busy."] },
    { absent: "#poster [role=progressbar]" },
    { click: "#poster-retry" },
    { attr: ["#poster", "data-state", "generating"] },
    { attr: ["#poster", "data-state", "done"] },
  ],
});
