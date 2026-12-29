import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldMenu: Disabled",
  summary: "One action is off, and the second picture has no menu while it is being uploaded.",
  tags: ["hold-menu"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#ready", "Enter"] },
    { focused: "[data-hold-item]:nth-child(1)" },
    { matches: "[data-hold-item]:nth-child(2):disabled" },
    { key: "ArrowDown" },
    { focused: "[data-hold-item]:nth-child(1)" },
    { key: "Escape" },
    { absent: "[data-hold-layer]" },
    { swipe: ["#uploading", 0, 0, { hold: 700 }] },
    { absent: "[data-hold-layer]" },
  ],
});
