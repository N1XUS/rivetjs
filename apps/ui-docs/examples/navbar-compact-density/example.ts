import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Navbar: Compact Density",
  summary: 'A dense tool bar: size="sm" and a height of 2.75rem.',
  tags: ["navbar"],
  status: "experimental",
  frame: { height: 320, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "nav[aria-label=Editor]" }],
});
