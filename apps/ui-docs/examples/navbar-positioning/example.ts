import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Navbar: Positioning",
  summary:
    'position="sticky" (the default) keeps the bar at the top, position="static" lets it scroll with the page, variant="cards" makes it a floating card.',
  tags: ["navbar"],
  status: "experimental",
  frame: { height: 360, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: "[data-slot=navbar-root][data-variant=cards]" },
    { matches: "header[data-slot=navbar][data-position=static]" },
    { matches: "[data-slot=navbar-root][data-variant=plain] > header[data-slot=navbar][data-position=sticky]" },
  ],
});
