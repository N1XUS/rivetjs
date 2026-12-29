import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldMenu: Tailwind CSS",
  summary: "A narrow menu with small corners and lines, on a darker page.",
  tags: ["hold-menu"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-hold-trigger].rounded-md" },
    { press: ["#photo", "Enter"] },
    { matches: "[data-hold-menu].border" },
    { matches: "[data-hold-backdrop].bg-backdrop" },
  ],
});
