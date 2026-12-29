import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldFan: Tailwind CSS",
  summary: "Square actions with a line, on a page that stays bright.",
  tags: ["hold-fan"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#photo", "Enter"] },
    { matches: "[data-hold-item].rounded-xl" },
    { matches: "[data-hold-backdrop].bg-transparent" },
    { expect: ["[data-hold-word]", "Like"] },
  ],
});
