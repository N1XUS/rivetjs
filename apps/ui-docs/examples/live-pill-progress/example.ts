import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LivePill: Progress of a Pull",
  summary: "Pull the pill down: the arrow turns with your finger, and the line below counts along.",
  tags: ["live-pill"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#upload", "data-scene", "small"] },
    { swipe: ["#upload [data-slot='live-pill-part']", 0, 120] },
    { attr: ["#upload", "data-scene", "open"] },
    { expect: ["#pulled", "Open: 100 %"] },
  ],
});
