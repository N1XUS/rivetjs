import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Navbar: Menu Toggle",
  summary:
    "Three triggers for one menu: the default burger (its bars slide together, then turn into an X), the same with its size, stroke and duration set, and own lucide icons as children. A window wide enough for the links hides them.",
  tags: ["navbar"],
  status: "experimental",
  frame: { height: 420, width: "phone" },
  show: ["src/routes/index.tsx"],
  test: [
    { viewport: [390, 700] },
    { click: "[data-shell-trigger=menu]" },
    { attr: ["[data-shell-trigger=menu] .morph-burger", "data-open", "true"] },
    { key: "Escape" },
    { attr: ["[data-shell-trigger=menu]", "aria-expanded", "false"] },
  ],
});
