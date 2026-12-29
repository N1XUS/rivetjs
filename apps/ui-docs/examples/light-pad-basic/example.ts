import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LightPad: Usage",
  summary: "White, one color, or a gradient of three. The strip below is lit by the same light.",
  tags: ["light-pad"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#lamp [data-slot='light-pad-status']", "Sunset"] },
    { click: "#lamp [role='radio']:has-text('White')" },
    { attr: ["#lamp", "data-kind", "white"] },
    { expect: ["#lamp [data-slot='light-pad-status']", "Warm white"] },
    { press: ["#lamp [data-slot='color-area-thumb']:not([data-merged]) input", "ArrowRight"] },
    { expect: ["#lamp [data-slot='light-pad-status']", "2750 K"] },
    { click: "#lamp [role='radio']:has-text('Color')" },
    { click: "#lamp [role='option']:nth-of-type(3)" },
    { expect: ["#lamp [data-slot='light-pad-status']", "Mint"] },
    { attr: ["#lamp [role='option']:nth-of-type(3)", "aria-selected", "true"] },
    { click: "#lamp [role='option']:nth-of-type(1)" },
    { attr: ["#lamp [role='option']:nth-of-type(1)", "aria-selected", "true"] },
    { attr: ["#lamp [role='option']:nth-of-type(3)", "aria-selected", "false"] },
  ],
});
