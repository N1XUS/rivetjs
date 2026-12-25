import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldFan: Usage",
  summary: "Hold anywhere on the photo and four actions open around the finger.",
  tags: ["hold-fan"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#fan-basic", 0, 0, { hold: 700 }] },
    { matches: "[data-hold-layer][data-open]" },
    { tap: "[role='menuitem']:has-text('Like')" },
    { expect: ["#fan-basic-status", "Liked"] },
    { absent: "[data-hold-layer]" },
    { press: ["#fan-basic", "Enter"] },
    { focused: "[role='menuitem']" },
    { expect: ["[data-hold-word]", "Save"] },
    { key: "ArrowRight" },
    { expect: ["[data-hold-word]", "Like"] },
    { key: "Escape" },
    { focused: "#fan-basic" },
  ],
});
