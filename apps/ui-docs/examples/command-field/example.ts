import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Command: Out of a search field",
  summary: "The palette opens out of the search field of a header, the icon stays where it is. With ⌘K or Ctrl K it is there at once.",
  tags: ["command", "search", "keyboard"],
  status: "experimental",
  frame: { height: "md" },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#search" },
    { matches: "[role=dialog]" },
    { fill: ["[data-slot=command-input]", "team"] },
    { absent: "[role=dialog] [data-key=projects]" },
    { key: "Enter" },
    { absent: "[role=dialog]" },
    { expect: ["#opened", "Harbour team"] },
  ],
});
