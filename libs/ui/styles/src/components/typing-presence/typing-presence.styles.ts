import "../../../out/typing-presence.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const typingPresenceVariants = tv({
  slots: {
    base: "typing-presence",
    content: "typing-presence__content",
    dot: "typing-presence__dot",
    dots: "typing-presence__dots",
    skin: "typing-presence__skin",
  },
});

export type TypingPresenceVariants = VariantProps<typeof typingPresenceVariants>;
