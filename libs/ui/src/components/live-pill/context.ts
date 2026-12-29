import { createContext, useContext } from "@rivetjs/reactivity";
import { inside } from "../../utils/inside.ts";

/** What `useLivePill()` gives, for content anywhere inside of the pill. */
export interface LivePillState {
  /** Name of the scene on show, or on its way. */
  scene: () => string;
  /** Changes to the scene of this name. */
  go: (scene: string) => void;
}

export const LivePillContext = createContext<LivePillState | undefined>(undefined);

/** Gives a part the state of its pill, and names the part when there is no pill. */
export const pillOf = (part: string): LivePillState => inside(useContext(LivePillContext), part, "LivePill");

/** The pill around: which scene shows, and the way to another one. */
export const useLivePill = (): LivePillState => pillOf("useLivePill");
