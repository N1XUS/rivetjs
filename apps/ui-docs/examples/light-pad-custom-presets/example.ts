import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "LightPad: Your Own Ready Lights",
  summary: "Ready lights with their names below, and a button beside them that keeps the light you have found.",
  tags: ["light-pad"],
  status: "experimental",
  frame: { height: 640 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#keep" },
    { expect: ["#kitchen [role='option']:nth-of-type(3)", "Mine 1"] },
    { attr: ["#kitchen [role='option']:nth-of-type(3)", "aria-selected", "true"] },
    { click: "#kitchen [role='option']:nth-of-type(2)" },
    { expect: ["#kitchen [data-slot='light-pad-status']", "Dinner"] },
    { click: "#kitchen [role='option']:nth-of-type(3)" },
    { expect: ["#kitchen [data-slot='light-pad-status']", "Mine 1"] },
  ],
});
