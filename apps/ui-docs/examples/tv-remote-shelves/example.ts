import { defineExample } from "@rivetjs/docs-kit/define.ts";

export default defineExample({
  title: "TvRemote: Shelves From Outside",
  summary: "The app holds the focus and what is open. The title below follows, and the button jumps to the last film.",
  tags: ["tv-remote"],
  status: "experimental",
  frame: { height: 560 },
  show: ["src/routes/index.tsx", "src/films.ts"],
  test: [
    { click: "#last" },
    { expect: ["#said", "Dune road, open"] },
    { attr: ["#tv [data-tv-shelves]", "data-open", ""] },
    { click: "#tv button[aria-label='Back']" },
    { expect: ["#said", "Dune road"] },
    { press: ["#tv [data-tv-pad]", "ArrowLeft"] },
    { expect: ["#said", "Ember"] },
  ],
});
