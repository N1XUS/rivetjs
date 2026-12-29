import { createContext } from "@rivetjs/reactivity";

import type { AudioPlayer } from "./types.ts";

/** The player around a part, e.g. for a transcript. */
export const AudioPlayerContext = createContext<AudioPlayer | undefined>(undefined);
