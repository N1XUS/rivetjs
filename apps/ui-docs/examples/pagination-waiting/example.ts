import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Pagination: Pages from a server",
  summary: "The page changes at once, the rows when they arrive: the old ones stay, pale after a moment, and the last page pressed wins.",
  tags: ["pagination", "async"],
  status: "experimental",
  frame: { height: "sm" },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#pagination-waiting-rows", "Adelaide Osei"] },
    { click: "[data-slot=pagination-next]" },
    { expect: ["[data-slot=pagination-link][aria-current=page]", "2"] },
    { click: "[data-slot=pagination-next]" },
    { expect: ["[data-slot=pagination-link][aria-current=page]", "3"] },
    { expect: ["#pagination-waiting-rows", "Ingrid Solheim"] },
    { matches: "#pagination-waiting-rows[aria-busy=false]" },
  ],
});
