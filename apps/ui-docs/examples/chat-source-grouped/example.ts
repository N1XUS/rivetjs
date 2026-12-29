import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "ChatSource: Grouped",
  summary: "Open the line: each icon flies to its source. Rest on one, or tap it, to read about it.",
  tags: ["chat-source"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: ".chat-sources__trigger" },
    { attr: [".chat-sources__trigger", "aria-expanded", "true"] },
    { expect: [".chat-sources__list", "Vis town guide"] },
  ],
});
