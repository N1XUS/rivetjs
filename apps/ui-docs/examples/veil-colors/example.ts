import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Veil: Colours",
  summary: "Any list of CSS colours. A new set blends in over about a second.",
  tags: ["veil", "segment"],
  status: "experimental",
  frame: { height: 460 },
  show: ["src/routes/index.tsx"],
  test: [{ matches: "#banner .veil canvas" }, { click: "#c-reef" }, { expect: ["#set", "Reef"] }, { click: "#c-meadow" }, { expect: ["#set", "Meadow"] }],
});
