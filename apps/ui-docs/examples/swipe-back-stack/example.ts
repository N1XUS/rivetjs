import { defineExample } from "@rivetjs/docs-kit/define.ts";

// The pages are routes of this site: src/routes/demo/music.
export default defineExample({
  title: "SwipeBack: Routes that cross",
  summary: "Two tabs with a stack each. Albums lead to artists and artists to albums, in circles, and every way back is the way you came.",
  tags: ["swipe-back", "routing"],
  status: "experimental",
  frame: { height: 640, width: "phone", page: "/demo/music/" },
  show: ["src/routes/demo/music/_layout.tsx", "src/demo/music/stack.ts", "src/demo/music/screens.tsx", "src/routes/demo/music/album/[id].tsx"],
  test: [
    { click: "a[href$='/low-tide-hours/']" },
    { expect: ["[data-address]", "/demo/music/album/low-tide-hours/"] },
    { click: "article a[href$='/odile-faro/']" },
    { expect: ["[data-address]", "/demo/music/artist/odile-faro/"] },
    { click: "nav a:nth-of-type(2)" },
    { expect: ["[data-address]", "/demo/music/artists/"] },
    { click: "nav a:nth-of-type(1)" },
    { expect: ["[data-address]", "/demo/music/artist/odile-faro/"] },
    { press: ["[aria-label='Back to Low Tide Hours']", "Enter"] },
    { expect: ["[data-address]", "/demo/music/album/low-tide-hours/"] },
    { press: ["[aria-label='Back to Albums']", "Enter"] },
    { absent: "article" },
  ],
});
