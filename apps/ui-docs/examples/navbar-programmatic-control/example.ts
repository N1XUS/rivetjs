import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Navbar: Programmatic Control",
  summary: "menuOpen takes a two-way signal, so a button outside opens the menu of a phone; useNavbar() reads it inside the bar.",
  tags: ["navbar"],
  status: "experimental",
  frame: { height: 420, width: "phone" },
  show: ["src/routes/index.tsx"],
  test: [
    { viewport: [390, 700] },
    { click: "#navbar-open-menu" },
    { expect: ["#navbar-menu-state", "open"] },
    { attr: ["[data-shell-trigger=menu]", "aria-expanded", "true"] },
    { click: "[data-shell-trigger=menu]" },
    { expect: ["#navbar-menu-state", "closed"] },
  ],
});
