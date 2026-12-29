import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Avatar: Colours from a Name",
  summary: "Type another name: initials and colours follow, the same name always looks the same.",
  tags: ["avatar"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [{ expect: [".avatar__fallback", "IH"] }, { fill: ["input", "Tom Wells"] }, { expect: [".avatar__fallback", "TW"] }],
});
