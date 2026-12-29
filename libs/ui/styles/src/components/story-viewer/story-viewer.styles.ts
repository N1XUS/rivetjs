import "../../../out/story-viewer.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const storyViewerVariants = tv({
  slots: {
    avatar: "story-viewer__avatar",
    bar: "story-viewer__bar",
    bars: "story-viewer__bars",
    base: "story-viewer",
    button: "story-viewer__button",
    caption: "story-viewer__caption",
    controls: "story-viewer__controls",
    face: "story-viewer__face",
    fill: "story-viewer__fill",
    footer: "story-viewer__footer",
    frame: "story-viewer__frame",
    layer: "story-viewer__layer",
    mover: "story-viewer__mover",
    name: "story-viewer__name",
    over: "story-viewer__over",
    page: "story-viewer__page",
    pages: "story-viewer__pages",
    picture: "story-viewer__picture",
    spinner: "story-viewer__spinner",
    top: "story-viewer__top",
    trigger: "story-viewer__trigger",
    veil: "story-viewer__veil",
    who: "story-viewer__who",
  },
});

export type StoryViewerVariants = VariantProps<typeof storyViewerVariants>;
