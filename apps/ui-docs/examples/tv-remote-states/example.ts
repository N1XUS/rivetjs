import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: States",
  summary: "Off, asked to switch on, and no answer. While it is off only the power key works.",
  tags: ["tv-remote"],
  status: "experimental",
  frame: { height: 960, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["#off", "data-off", ""] },
    { attr: ["#asked [data-power]", "data-state", "asked"] },
    { attr: ["#lost [data-power]", "data-state", "unanswered"] },
    { expect: ["#lost [role='status']", "No answer"] },
  ],
});
