import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HomePlan: Markers",
  summary: "The robot and the leak are at places of the plan. Send the robot to the next room, turn the home, or open a room.",
  tags: ["home-plan"],
  status: "experimental",
  frame: { height: 480 },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [{ expect: ["#robot", "Kitchen"] }, { click: "#next" }, { expect: ["#robot", "Living room"] }, { click: "#leak" }, { absent: "#leak" }],
});
