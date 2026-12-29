import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldMenu: A press opens, a hold offers",
  summary: "File rows with an action of their own on a press; holding one shows the rest.",
  tags: ["hold-menu"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#file-lease", 0, 4, { hold: 700 }] },
    { matches: "[data-hold-layer][data-open]" },
    { tap: "[role='menuitem']:has-text('Download')" },
    { expect: ["#files-status", "Downloading Lease 2027.pdf"] },
    { absent: "[data-hold-layer]" },
    { tap: "#file-plan" },
    { expect: ["#files-status", "Opened Floor plan.png"] },
    { press: ["#file-budget", "Shift+F10"] },
    { focused: "[data-hold-item]:nth-child(1)" },
    { key: "d" },
    { key: "Enter" },
    { expect: ["#files-status", "Downloading Budget.xlsx"] },
  ],
});
