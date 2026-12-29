import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LivePill: Tailwind CSS",
  summary: "A blue pill with smaller corners. The shape is drawn from your colour and radius while it moves.",
  tags: ["live-pill"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[aria-label='Show the gate']" },
    { attr: ["#flight", "data-scene", "open"] },
    { expect: ["#flight [data-slot='live-pill-scene']:not([hidden])", "Gate B12"] },
  ],
});
