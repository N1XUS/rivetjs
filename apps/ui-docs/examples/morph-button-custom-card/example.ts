import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "MorphButton: Custom Card",
  summary: "A component of the app in the card reads the button and presses it again.",
  tags: ["morph-button", "button"],
  status: "experimental",
  frame: { height: 260 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#order [data-slot='morph-button-idle']" },
    { attr: ["#order", "data-status", "card"] },
    { expect: ["#count", "1 sent"] },
    { click: "#again" },
    { attr: ["#order", "data-status", "pending"] },
    { attr: ["#order", "data-status", "card"] },
    { expect: ["#count", "2 sent"] },
    { click: "#order >> text=Done" },
    { attr: ["#order", "data-status", "idle"] },
  ],
});
