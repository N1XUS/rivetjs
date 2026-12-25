import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "BlindControl: A motor",
  summary: "The grip goes where you pull it, a pale line stays with it, and the blind follows at its own speed.",
  tags: ["blind-control", "device"],
  status: "experimental",
  frame: { height: 500 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "[data-slot='blind-control-stop']:nth-of-type(3)" },
    { attr: ["#blind", "data-face", "asked"] },
    { expect: ["[data-slot='blind-control-status']", "Coming down"] },
    { expect: ["[data-slot='blind-control-status']", "Closed"] },
    { attr: ["#blind", "data-face", "ok"] },
  ],
});
