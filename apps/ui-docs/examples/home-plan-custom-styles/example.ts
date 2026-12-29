import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Tailwind CSS",
  summary: "Sharper corners, a line around the card, names in capitals and square buttons, from classes on the root and on its parts.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [{ matches: "[data-home-plan-tag='living'].uppercase" }, { matches: "[data-slot='home-plan-turn'].rounded-lg" }],
});
