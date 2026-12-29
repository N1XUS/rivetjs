import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldFan: Links and Buttons Inside",
  summary: "A recipe with a link in it: tap the link to follow it, hold the card for the fan, or use the three dots.",
  tags: ["hold-fan"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { tap: "#cook" },
    { matches: "#cook:target" },
    { absent: "[data-hold-layer]" },
    { swipe: ["#recipe", 0, 0, { hold: 700 }] },
    { tap: "[role='menuitem']:has-text('Cook tonight')" },
    { expect: ["#plan", "Planned for tonight"] },
    { absent: "[data-hold-layer]" },
    { press: ["[aria-label='Actions for the recipe']", "Enter"] },
    { expect: ["[data-hold-word]", "Tonight"] },
    { key: "Escape" },
    { focused: "[aria-label='Actions for the recipe']" },
  ],
});
