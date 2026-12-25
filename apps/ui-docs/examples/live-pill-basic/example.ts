import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LivePill: Usage",
  summary: "One pill, five scenes: the icon turns into a cover, then into a face, and the buttons follow.",
  tags: ["live-pill", "segment"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='segment'] >> text=Call" },
    { attr: ["#pill", "data-scene", "call"] },
    { name: ["#pill [data-slot='live-pill-scene']:not([hidden])", "Maya Lind is calling"] },
    { click: "[aria-label='Answer']" },
    { attr: ["#pill", "data-scene", "music"] },
    { attr: ["#pill", "data-moving", null] },
    { click: "[data-slot='segment'] >> text=Timer" },
    { attr: ["#pill", "data-moving", null] },
    { press: ["[aria-label='Stop the timer']", "Enter"] },
    { attr: ["#pill", "data-scene", "idle"] },
    { expect: ["#pill [role='status']", "Notifications on"] },
  ],
});
