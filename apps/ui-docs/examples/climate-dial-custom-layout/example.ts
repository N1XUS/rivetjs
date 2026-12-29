import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ClimateDial: Custom layout",
  summary: "A name and a switch for the way it works above the dial, and presets in place of the two buttons.",
  tags: ["climate-dial", "segment", "button"],
  status: "experimental",
  frame: { height: 600 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#presets button:has-text('Movie')" },
    { expect: ["#words", "Warming up"] },
    { click: "#mode [role='radio']:has-text('Off')" },
    { attr: ["#climate", "data-disabled", "true"] },
  ],
});
