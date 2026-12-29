import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "InputGroup: One Eye for Two Passwords",
  summary: "One button shows and hides both fields.",
  tags: ["input-group", "password"],
  status: "experimental",
  frame: { height: 300, auto: true },
  show: ["src/routes/index.tsx"],
  test: [
    { fill: ["input[name=password]", "kayak-Vis-26"] },
    { click: "button[aria-label='Show passwords']" },
    { attr: ["input[name=password]", "type", "text"] },
    { attr: ["input[name=repeat]", "type", "text"] },
  ],
});
