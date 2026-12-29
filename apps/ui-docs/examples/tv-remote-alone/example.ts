import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Only the remote",
  summary: "Without a picture of the screen, for a television that does not say what it shows.",
  tags: ["tv-remote", "remote"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#bedroom-tv [data-tv-pad]", 70, 0, { hold: 60 }] },
    { expect: ["#sent", "right"] },
    { tap: "#bedroom-tv [data-tv-pad]" },
    { expect: ["#sent", "OK"] },
    { click: "#bedroom-tv button[aria-label='Down']" },
    { expect: ["#sent", "down"] },
    { click: "#bedroom-tv button[aria-label='Home']" },
    { expect: ["#sent", "home"] },
  ],
});
