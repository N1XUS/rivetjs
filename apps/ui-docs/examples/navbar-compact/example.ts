import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Navbar: Compact",
  summary: 'size="sm": a lower bar with smaller links.',
  tags: ["navbar"],
  status: "experimental",
  frame: { height: 320, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "[data-slot=navbar-root][data-size=sm]" }],
});
