import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatSource: Stacked Favicons",
  summary: "Your own line, and a function that draws each source.",
  tags: ["chat-source"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { matches: ".chat-sources__favicons" },
    { click: ".chat-sources__trigger" },
    { attr: [".chat-sources__trigger", "aria-expanded", "true"] },
    { expect: [".chat-sources__list", "Browser support"] },
  ],
});
