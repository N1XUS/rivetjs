import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SceneButton: Custom status",
  summary: "An icon before the words, and a button that asks the one that is missing.",
  tags: ["scene-button", "device"],
  status: "experimental",
  frame: { height: 280 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#line", "Everything is quiet"] },
    { click: "#night" },
    { expect: ["#line", "Door didn’t answer"] },
    { click: "[data-slot='scene-button-retry']" },
    { expect: ["#line", "Good night is on"] },
  ],
});
