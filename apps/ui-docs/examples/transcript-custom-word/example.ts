import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Transcript: Custom Turn and Word",
  summary: "A picture beside the name, names of people marked, a footnote that is a button of its own.",
  tags: ["transcript"],
  status: "experimental",
  frame: { height: 300 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "#note" }, { expect: ["#says", "Release 4.2"] }, { click: "[data-slot=transcript-word] >> text=ship" }, { expect: ["#says", "0:01"] }],
});
