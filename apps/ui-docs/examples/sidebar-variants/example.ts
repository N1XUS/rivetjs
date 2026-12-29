import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar: variants and side",
  summary: 'variant="plain" (hairlines), "cards" (the parts float) and "inset" (the page on a card); side="right" mirrors.',
  tags: ["sidebar", "navigation"],
  status: "experimental",
  frame: { height: 420, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[data-slot=app-layout]", "data-variant", "plain"] },
    { click: "#sbv-cards" },
    { attr: ["[data-slot=app-layout]", "data-variant", "cards"] },
    { click: "#sbv-inset" },
    { attr: ["[data-slot=app-layout]", "data-variant", "inset"] },
    { click: "#sbv-side" },
    { attr: ["[data-slot=app-layout]", "data-side", "right"] },
  ],
});
