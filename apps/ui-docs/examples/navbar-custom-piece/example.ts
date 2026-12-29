import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Navbar: Your own content",
  summary: "Steps of a checkout between the brand and a help link: any element stands in the bar, in any order.",
  tags: ["navbar", "navigation", "customization"],
  status: "experimental",
  frame: { height: 220, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ expect: ["#ncp-steps", "Delivery"] }, { attr: ["#ncp-steps [aria-current]", "aria-current", "step"] }],
});
