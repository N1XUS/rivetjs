import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Transcript: While Somebody Speaks",
  summary: "Words arrive and get corrected. The ones that are there stay as they are, also under the focus.",
  tags: ["transcript"],
  status: "experimental",
  frame: { height: 320 },
  show: ["src/routes/index.tsx"],
  test: [
    { click: "#next" },
    { expect: ["[data-slot=transcript]", "Good morning everyone"] },
    { click: "#next" },
    { expect: ["[data-slot=transcript]", "everyone,"] },
  ],
});
