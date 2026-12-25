import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: Add to cart",
  summary: "The button opens into the cart; the picture comes along.",
  tags: ["morph-button", "card", "button", "animated-number"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#add [data-slot='morph-button-idle']" },
    { attr: ["#add", "data-status", "pending"] },
    { attr: ["#add", "data-status", "card"] },
    { attr: ["#add", "data-moving", null] },
    { click: "[aria-label='One more']" },
    { expect: ["#count", "2"] },
    { press: ["#add [data-slot='morph-button-card'] >> text=Done", "Enter"] },
    { attr: ["#add", "data-status", "idle"] },
    { focused: "#add [data-slot='morph-button-idle']" },
  ],
});
