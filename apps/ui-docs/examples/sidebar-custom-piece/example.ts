import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Sidebar: Your own content",
  summary: "A storage card in the footer that leaves with the words, a row with a bar in it and a row that cannot be used.",
  tags: ["sidebar", "navigation", "customization"],
  status: "experimental",
  frame: { height: 460, width: "full" },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#scp-storage", "41 of 50 GB"] },
    { attr: ["#scp-billing", "disabled", ""] },
    { click: "#scp-trigger" },
    { attr: ["#scp-storage", "data-shell-fade", "words"] },
  ],
});
