import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Navbar: Your own look",
  summary: "A higher bar in the colour of the brand, with round links.",
  tags: ["navbar", "navigation", "customization"],
  status: "experimental",
  frame: { height: 220, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ attr: ["#ncs-menu", "aria-current", "page"] }],
});
