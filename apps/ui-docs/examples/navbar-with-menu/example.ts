import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Navbar: With Menu",
  summary: "The trigger opens the links of a phone as a panel over the page; Escape, a press beside it or a link closes it.",
  tags: ["navbar"],
  status: "experimental",
  frame: { height: 420, width: "phone" },
  show: ["src/routes/index.tsx"],
  test: [
    { viewport: [390, 700] },
    { click: "[data-shell-trigger=menu]" },
    { attr: ["[data-shell-trigger=menu]", "aria-expanded", "true"] },
    { matches: "[data-slot=navbar-root][data-phone-open]" },
    { key: "Escape" },
    { attr: ["[data-shell-trigger=menu]", "aria-expanded", "false"] },
  ],
});
