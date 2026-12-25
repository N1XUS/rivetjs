import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  status: "experimental",
  title: "SplitBill: Ask for the money",
  summary: "The app holds the parts in a signal. Two presets write to it, and the button below knows who owes how much.",
  tags: ["split-bill", "slide-to-confirm"],
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["[data-slot='slide-to-confirm']", "Slide to ask for €98.00"] },
    { click: "#nights" },
    { expect: ["[data-split-person='ines'] [data-slot='split-bill-amount']", "€42.00"] },
    { expect: ["[data-slot='slide-to-confirm']", "Slide to ask for €84.00"] },
    { click: "[data-split-person='tom']" },
    { attr: ["[data-split-person='tom']", "aria-pressed", "false"] },
  ],
});
