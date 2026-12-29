import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Navbar: Responsive Mobile Menu",
  summary: "Links written once: in the bar of a window, and in the menu behind the trigger below 768px.",
  tags: ["navbar"],
  status: "experimental",
  frame: { height: 420, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "header[data-slot=navbar]" },
    { matches: "[data-slot=navbar-root]:not([data-phone-open])" },
    { viewport: [390, 700] },
    { click: "[data-shell-trigger=menu]" },
    { matches: "[data-slot=navbar-root][data-phone-open]" },
  ],
});
