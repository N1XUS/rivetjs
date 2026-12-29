import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "HoldFan: Custom Action",
  summary: "Hold the photo and let go on a face: it is sent to this person. The faces are the actions.",
  tags: ["hold-fan"],
  status: "experimental",
  frame: { height: 420 },
  show: ["src/routes/index.tsx"],
  test: [
    { expect: ["#said", "Hold the photo"] },
    { press: ["#photo", "Enter"] },
    { expect: ["#said", "To whom?"] },
    { expect: ["[data-hold-word]", "Mia"] },
    { key: "ArrowRight" },
    { expect: ["[data-hold-word]", "Leo"] },
    { key: "Enter" },
    { expect: ["#said", "Sent to Leo"] },
    { absent: "[data-hold-layer]" },
  ],
});
