import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Dropdown: Move a File",
  summary: "A second menu that opens beside the first one with a mouse, and in the same panel on touch and in narrow windows.",
  tags: ["dropdown", "menu"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "button[aria-label='More']" }, { matches: "[role=menu]" }],
});
