import "../../../out/transcript.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const transcriptVariants = tv({
  slots: {
    base: "transcript",
    hint: "transcript__hint",
    speaker: "transcript__speaker",
    text: "transcript__text",
    turn: "transcript__turn",
    word: "transcript__word",
  },
});

export type TranscriptVariants = VariantProps<typeof transcriptVariants>;
