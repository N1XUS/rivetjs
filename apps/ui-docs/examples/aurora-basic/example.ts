import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Aurora: Usage",
  summary: "Put Aurora inside any box. Its light rises from the bottom edge, behind the content.",
  tags: ["aurora", "card"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#session .aurora canvas" }, { attr: ["#session .aurora", "data-look", "dither"] }],
});
