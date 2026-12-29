import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Navbar: Hide on Scroll",
  summary: 'whenScrolled="hide": the bar leaves with the page as you scroll down and comes back as you scroll up.',
  tags: ["navbar"],
  status: "experimental",
  frame: { height: 961, auto: true, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "header[data-slot=navbar][data-when-scrolled=hide]" }, { wheel: ["main", 600] }, { matches: "[data-slot=navbar-root][data-strip-away]" }],
});
