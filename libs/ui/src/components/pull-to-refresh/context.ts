import { createContext, useContext } from "@rivetjs/reactivity";

/** What an `indicator` function gets and `usePullToRefresh()` returns. */
export interface PullToRefreshState {
  /** Pulled so far that letting go loads. */
  isArmed: () => boolean;
  /** Whether the list waits for new content now. */
  isRefreshing: () => boolean;
  /** Loads the list again, the same as a pull. */
  refresh: () => void;
}

export const PullToRefreshContext = createContext<PullToRefreshState | undefined>(undefined);

/** Whether the list loads, and the way to load it, for your own parts inside it: a button in an empty list. */
export const usePullToRefresh = (): PullToRefreshState => {
  const context = useContext(PullToRefreshContext);
  if (!context) throw new Error("usePullToRefresh() outside PullToRefresh");
  return context;
};
