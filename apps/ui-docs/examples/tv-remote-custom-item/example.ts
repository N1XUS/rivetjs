import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Custom item",
  summary: "The minutes that are left on a picture, and a page of the film when it is open. Swipe, then tap the pad.",
  tags: ["tv-remote"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx", "src/films.ts"],
  test: [
    { expect: ["#tv [data-focused]", "42 min"] },
    { press: ["#tv [data-tv-pad]", "ArrowRight"] },
    { press: ["#tv [data-tv-pad]", "ArrowRight"] },
    { expect: ["#tv [data-focused]", "8 min"] },
    { press: ["#tv [data-tv-pad]", "Enter"] },
    { expect: ["#page", "Ember"] },
    { attr: ["#tv [data-tv-shelves]", "data-open", ""] },
  ],
});
