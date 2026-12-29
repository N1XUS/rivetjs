import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar: agent hub",
  summary: "A compact AI agent sidebar: new chat and search, workspaces with counts, recent chats with hover actions and a user dropdown; collapses to icons.",
  tags: ["sidebar", "navigation", "dropdown", "ai"],
  status: "experimental",
  frame: { height: 520, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#sah-churn", "aria-current", "page"] },
    { expect: ["#sah-count-support", "12"] },
    { click: "#sah-benchmarks" },
    { attr: ["#sah-benchmarks", "aria-current", "page"] },
    { expect: ["#sah-title", "Compare vector database benchmarks"] },
    { click: "#sah-new" },
    { expect: ["#sah-title", "New chat"] },
    { click: "#sah-user" },
    { matches: "[role=menu][aria-label=Account]" },
    { key: "Escape" },
    { absent: "[role=menu]" },
    { click: "#sah-trigger" },
    { matches: "[data-slot=app-layout][data-collapsible=icon]:not([data-open])" },
    { hover: "#sah-new" },
    { expect: ["[role=tooltip]", "New chat"] },
  ],
});
