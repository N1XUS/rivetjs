import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "SlideToConfirm: Other Languages",
  summary: "Every word is yours, also those a screen reader says while the keys move the thumb.",
  tags: ["slide-to-confirm"],
  status: "experimental",
  frame: { height: 160 },
  show: ["src/routes/index.tsx"],
  test: [
    { attr: ["[role='slider']", "aria-valuetext", "0 Prozent"] },
    { press: ["[role='slider']", "End"] },
    { attr: ["[role='slider']", "aria-valuetext", "Mit der Eingabetaste bestätigen"] },
    { press: ["[role='slider']", "Enter"] },
    { expect: ["[data-slot='slide-to-confirm-status']", "Bitte warten"] },
    { expect: ["[data-slot='slide-to-confirm-status']", "Bezahlt"] },
  ],
});
