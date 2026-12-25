import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "EnergyFlow: In your language",
  summary: "Every word is a label, numbers and times follow the locale. Here in Ukrainian.",
  tags: ["energy-flow", "i18n"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#energy [data-energy-place='car']", "3,6 кВт"] },
    { press: ["#energy input", "Home"] },
    { expect: ["#energy", "Енергія з мережі"] },
    { click: "#energy [data-energy-now]" },
    { expect: ["#energy", "12:30"] },
  ],
});
