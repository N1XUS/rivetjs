import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "SplitBill: Dinner with a tip",
  summary: "Drag a line between two people, press a name to leave somebody out, add a tip. The parts always add up to the total, to the cent.",
  tags: ["split-bill", "toggle-button", "card"],
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-split-person='kai']" },
    { attr: ["[data-split-person='kai']", "aria-pressed", "false"] },
    { expect: ["[data-split-person='mia'] [data-slot='split-bill-amount']", "€28.80"] },
    { expect: ["[data-slot='split-bill-status']", "You €28.80, Mia €28.80, Noor €28.80"] },
    { click: "[data-slot='toggle-button']" },
    { expect: ["[data-slot='split-bill-total']", "€95.04"] },
    { expect: ["[data-split-person='mia'] [data-slot='split-bill-amount']", "€31.68"] },
    { press: ["[data-split-handle='mia']", "ArrowRight"] },
    { expect: ["[data-split-person='you'] [data-slot='split-bill-amount']", "€32.70"] },
    { click: "[data-slot='split-bill-even']" },
    { expect: ["[data-split-person='you'] [data-slot='split-bill-amount']", "€31.68"] },
  ],
});
