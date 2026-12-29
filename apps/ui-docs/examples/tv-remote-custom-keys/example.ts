import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Custom keys",
  summary: "Subtitles and the source beside Back, and two keys that start a channel.",
  tags: ["tv-remote"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#tv button[aria-label='Source']" },
    { expect: ["#sent", "HDMI 2"] },
    { click: "#tv button[aria-label='Channel 2']" },
    { expect: ["#sent", "Channel 2"] },
    { click: "#tv button[aria-label='Back']" },
    { expect: ["#sent", "Back"] },
  ],
});
