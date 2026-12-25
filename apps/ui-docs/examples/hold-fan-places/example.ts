import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldFan: Places nearby",
  summary: "Cards of places: hold one to save it, call it, share it or get the way there.",
  tags: ["hold-fan", "chip", "toast"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#place-sill", 0, 0, { hold: 700 }] },
    { matches: "[data-hold-layer][data-open]" },
    { tap: "[role='menuitem']:has-text('Save')" },
    { expect: ["#place-sill", "Saved"] },
    { absent: "[data-hold-layer]" },
    { press: ["#place-orchard", "Enter"] },
    { focused: "[role='menuitem']" },
    { key: "w" },
    { expect: ["[data-hold-word]", "Way there"] },
    { key: "Enter" },
    { expect: ["[data-slot='toast-region']", "12 minutes on foot"] },
  ],
});
