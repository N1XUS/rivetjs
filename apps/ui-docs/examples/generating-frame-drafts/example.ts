import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "GeneratingFrame: Several drafts",
  summary: "Four drafts finish one after another. Each box keeps its size, so nothing on the page moves.",
  tags: ["generating-frame"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#draft-1", "data-state", "generating"] },
    { attr: ["#draft-1", "data-state", "done"] },
    { attr: ["#draft-4", "data-state", "done"] },
    { expect: ["#drafts-status", "4 of 4 drafts are ready"] },
  ],
});
