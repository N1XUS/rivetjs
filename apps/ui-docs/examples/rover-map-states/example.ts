import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "RoverMap: States",
  summary: "It works, waits, is caught and is done. Your app says which, with where the robot is and what it has driven.",
  tags: ["rover-map"],
  status: "experimental",
  frame: { height: 1560, auto: true },
  show: ["src/routes/index.tsx", "src/home.ts"],
  test: [{ attr: ["#run", "data-state", "run"] }, { expect: ["#caught", "Caught on a cable: Kitchen"] }, { expect: ["#done", "Done: 24 m² in 14 min"] }],
});
