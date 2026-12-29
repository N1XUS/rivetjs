import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldButton: Custom Answer",
  summary: "Your own icon and words. The first try fails: the line below says why.",
  tags: ["hold-button"],
  status: "experimental",
  frame: { height: 240 },
  show: ["src/routes/index.tsx"],
  test: [
    { swipe: ["#deploy", 0, 0, { hold: 1300 }] },
    { expect: ["#deploy-status", "Tests are still running"] },
    { swipe: ["#deploy", 0, 0, { hold: 1300 }] },
    { attr: ["#deploy", "data-state", "done"] },
    { expect: ["#deploy", "On its way"] },
  ],
});
