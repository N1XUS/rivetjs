import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldFan: A Press Opens, a Hold Offers",
  summary: "A short press turns the card over, a hold opens the fan.",
  tags: ["hold-fan"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { tap: "#card" },
    { expect: ["#card", "Prunus avium"] },
    { absent: "[data-hold-layer]" },
    { swipe: ["#card", 0, 0, { hold: 700 }] },
    { matches: "[data-hold-layer][data-open]" },
    { tap: "[role='menuitem']:has-text('Like')" },
    { absent: "[data-hold-layer]" },
    { expect: ["#card", "Prunus avium"] },
  ],
});
