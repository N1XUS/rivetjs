import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Custom screen",
  summary: "A menu of the app that follows the remote: up and down choose, OK takes it.",
  tags: ["tv-remote"],
  status: "experimental",
  frame: { height: 540 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#tv [data-tv-pad]", "ArrowDown"] },
    { expect: ["#menu [aria-current='true']", "Radio"] },
    { press: ["#tv [data-tv-pad]", "Enter"] },
    { expect: ["#playing", "Radio"] },
    { click: "#tv button[aria-label='Down']" },
    { expect: ["#menu [aria-current='true']", "Aquarium"] },
  ],
});
