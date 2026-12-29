import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldMenu: Open State",
  summary: "Pictures that change every two seconds stand still while the menu is open. The caption knows it as well.",
  tags: ["hold-menu"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx"],
  test: [
    { press: ["#slides", "Enter"] },
    { expect: ["#caption", "Standing still"] },
    { key: "Escape" },
    { expect: ["#caption", "Changing every two seconds"] },
  ],
});
