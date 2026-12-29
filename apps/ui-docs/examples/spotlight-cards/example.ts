import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Spotlight: Grid of Cards",
  summary: "One Spotlight per card: the light passes from card to card, and only the cards you touch draw.",
  tags: ["spotlight", "card"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx"],
  test: [{ hover: "#card-0" }, { matches: "#card-0 .spotlight canvas" }, { absent: "#card-5 .spotlight canvas" }],
});
