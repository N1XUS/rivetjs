import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LightPad: Several lamps",
  summary: "One pad for every lamp of a room. What a lamp cannot do is switched off, not hidden.",
  tags: ["light-pad"],
  status: "experimental",
  frame: { height: 620 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#lamp [data-slot='light-pad-label']", "Floor lamp"] },
    { click: "[aria-label='Ceiling']" },
    { expect: ["#lamp [data-slot='light-pad-label']", "Ceiling"] },
    { attr: ["#lamp [role='radio']:nth-of-type(3)", "disabled", ""] },
    { click: "#lamp [role='option']:nth-of-type(3)" },
    { expect: ["#lamp [data-slot='light-pad-status']", "Neutral"] },
    { click: "[aria-label='Floor lamp']" },
    { expect: ["#lamp [data-slot='light-pad-status']", "Lagoon"] },
  ],
});
