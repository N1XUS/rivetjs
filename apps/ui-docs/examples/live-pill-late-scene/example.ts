import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LivePill: A Call That Comes In",
  summary: "The scene of the call is in the page only while somebody calls. The pill turns into it all the same.",
  tags: ["live-pill", "button"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { absent: "[data-scene-name='call']" },
    { click: "#ring" },
    { attr: ["#phone", "data-scene", "call"] },
    { name: ["#phone [data-slot='live-pill-scene']:not([hidden])", "Omar is calling"] },
    { click: "[aria-label='Decline']" },
    { attr: ["#phone", "data-moving", null] },
    { expect: ["#phone [data-slot='live-pill-scene']:not([hidden])", "Pasta"] },
    { absent: "[data-scene-name='call']" },
    { click: "#ring" },
    { attr: ["#phone", "data-scene", "call"] },
    { name: ["#phone [data-slot='live-pill-scene']:not([hidden])", "Mia is calling"] },
  ],
});
