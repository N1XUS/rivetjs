import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Usage",
  summary: "A pad for swipes, the volume and the keys you handle.",
  tags: ["tv-remote"],
  status: "experimental",
  frame: { height: 340 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#tv input", "ArrowUp"] },
    { expect: ["#tv [data-tv-volume]", "35"] },
    { click: "#tv button[aria-label='Mute']" },
    { expect: ["#tv [data-tv-volume]", "Muted"] },
  ],
});
