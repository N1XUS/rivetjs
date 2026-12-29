import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Spotlight: Usage",
  summary: "Move the pointer over the card. A coloured trail follows it under the content and cools behind it.",
  tags: ["spotlight", "card", "button"],
  status: "experimental",
  frame: { height: 360 },
  show: ["src/routes/index.tsx"],
  test: [{ absent: "canvas" }, { hover: "#plan" }, { matches: "#plan .spotlight[data-look=glow] canvas" }],
});
