import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "DoorLock: Sizes",
  summary: "The medium lock for a screen of its own, the small one beside other things.",
  tags: ["door-lock"],
  status: "experimental",
  frame: { height: 320, auto: true },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#large.door-lock:not(.door-lock--sm)" }, { matches: "#small.door-lock--sm" }],
});
