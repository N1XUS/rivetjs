import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Custom styles",
  summary: "Square keys, a dark pad and a coloured power key, by classes on the parts.",
  tags: ["tv-remote"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#tv .bg-neutral-900" }, { click: "#tv button[aria-label='Down']" }, { expect: ["#sent", "down"] }],
});
