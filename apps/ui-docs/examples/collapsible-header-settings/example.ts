import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "CollapsibleHeader: Large title and search",
  summary: "A settings page. The search field folds first, then the title; the focus in the field opens both.",
  tags: ["collapsible-header", "search-field", "item-card-group", "switch"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#settings", 0, -300] },
    { attr: ["[data-slot='collapsible-header']", "data-folded", ""] },
    { press: ["#settings-search", "ArrowRight"] },
    { attr: ["[data-slot='collapsible-header']", "data-folded", null] },
    { fill: ["#settings-search", "night"] },
    { expect: ["#settings", "Dark at night"] },
    { absent: "[aria-label='Wi-Fi only']" },
    { fill: ["#settings-search", "xyz"] },
    { expect: ["#settings", "No setting"] },
  ],
});
