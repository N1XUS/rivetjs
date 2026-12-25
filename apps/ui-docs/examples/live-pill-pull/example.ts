import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LivePill: Pull, and two at once",
  summary: "Pull a pill down to open it. A second activity splits off like a drop.",
  tags: ["live-pill", "waveform", "button"],
  status: "experimental",
  frame: { height: 400 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#song", 0, 100] },
    { attr: ["#two", "data-scene", "alone"] },
    { attr: ["#two", "data-moving", null] },
    { swipe: ["#song", 0, -100] },
    { attr: ["#two", "data-scene", "music"] },
    { click: "#start-timer" },
    { attr: ["#two", "data-scene", "both"] },
    { attr: ["#two", "data-moving", null] },
    { press: ["[aria-label='Show the timer']", "Enter"] },
    { attr: ["#two", "data-scene", "timer"] },
    { focused: "[aria-label='Hide the timer']" },
    { attr: ["#two", "data-moving", null] },
    { click: "[aria-label='Stop the timer']" },
    { attr: ["#two", "data-scene", "music"] },
    { attr: ["#two", "data-moving", null] },
  ],
});
