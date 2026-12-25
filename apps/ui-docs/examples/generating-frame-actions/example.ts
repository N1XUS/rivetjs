import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GeneratingFrame: Keep or try again",
  summary: "The question appears when the picture is ready. Trying again brings the field back over the old picture.",
  tags: ["generating-frame", "card", "button"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#cover-frame", "data-state", "done"] },
    { expect: ["#cover-text", "Use this cover?"] },
    { click: "#cover-retry" },
    { expect: ["#cover-text", "Drawing version 2"] },
    { attr: ["#cover-frame", "data-state", "done"] },
    { click: "#cover-keep" },
    { expect: ["#cover-text", "Version 2 is your cover."] },
  ],
});
