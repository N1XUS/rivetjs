import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Branches: Usage",
  summary: "Press a name to switch, drag it onto another one to merge, press a commit for more. Undo takes the last step back.",
  tags: ["branches"],
  status: "experimental",
  frame: { height: 660 },
  show: ["src/routes/index.tsx", "src/history.ts"],
  test: [
    { expect: ["[data-slot=branches-status]", "2 ahead of main, 2 behind"] },
    { drag: ["[data-branches-rows] [data-branches-name=photos]", "[data-branches-rows] [data-branches-name=main]"] },
    { expect: ["[data-slot=branches-status]", "1 branch not merged yet"] },
    { matches: "[data-branches-rows] [data-branches-fold=photos]" },
    { click: "[data-slot=branches-undo]" },
    { expect: ["[data-slot=branches-status]", "2 ahead of main, 2 behind"] },
  ],
});
