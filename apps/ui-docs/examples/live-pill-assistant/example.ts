import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LivePill: Assistant",
  summary: "The orb grows while it thinks and shrinks next to the answer.",
  tags: ["live-pill", "voice-orb", "waveform", "animated-number"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Ask the assistant']" },
    { attr: ["#assistant", "data-scene", "listening"] },
    { attr: ["#assistant", "data-scene", "answer"] },
    { attr: ["#assistant", "data-moving", null] },
    { click: "#assistant >> text=Add a seat" },
    { expect: ["#price", "76"] },
    { click: "#assistant >> text=Done" },
    { attr: ["#assistant", "data-scene", "idle"] },
  ],
});
