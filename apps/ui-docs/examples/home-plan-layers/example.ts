import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Your Own Drawing",
  summary: "Two boxes make a plant. Walls and furniture hide it as they should, from every side.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [{ attr: ["#home", "data-view", "3d"] }, { attr: ["#home", "data-large", ""] }],
});
