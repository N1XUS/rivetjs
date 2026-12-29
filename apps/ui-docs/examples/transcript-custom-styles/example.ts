import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "Transcript: Tailwind CSS",
  summary: "A serif text, the spoken word underlined in place of its background.",
  tags: ["transcript"],
  status: "experimental",
  frame: { height: 220 },
  show: ["src/routes/index.tsx"],
  test: [{ click: "[data-slot=transcript-word] >> text=pass." }, { expect: ["[data-word][data-active]", "pass."] }],
});
