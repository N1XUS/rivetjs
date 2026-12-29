import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar: controlled",
  summary: "open and phoneOpen are two-way signals; a button in the page turns whichever menu the screen shows.",
  tags: ["sidebar", "navigation", "controlled"],
  status: "experimental",
  frame: { height: 420, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#sbc-state", "open"] },
    { click: "#sbc-toggle" },
    { matches: "[data-slot=app-layout]:not([data-open])" },
    { expect: ["#sbc-state", "closed"] },
    { click: "#sbc-trigger" },
    { expect: ["#sbc-state", "open"] },
  ],
});
