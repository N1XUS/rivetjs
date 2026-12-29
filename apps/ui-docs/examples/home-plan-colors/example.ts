import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Colors",
  summary: "Card, floor, walls, furniture and light are yours. Shadows, tops of the walls and words are worked out from them.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 520 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [
    { attr: ["#home", "data-tone", "dark"] },
    { click: "[role='radio']:has-text('Clay')" },
    { attr: ["#home", "data-tone", "light"] },
    { attr: ["#home", "data-floor-tone", "light"] },
    { click: "[role='radio']:has-text('Night')" },
    { attr: ["#home", "data-tone", "dark"] },
  ],
});
