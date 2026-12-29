/** Where the goal line is, as a share of the height of a pot. */
export const GOAL_LEVEL = 0.88;
/** Above this the pot is full, however far past the goal it is. */
const FULL = 0.93;
/** What little there is can still be seen. */
const FLOOR = 0.08;

/** Tells how high the money stands in a pot, as a share of its height. The server writes the first level with it too. */
export function potLevel(amount: number, goal: number): number {
  const share = goal > 0 ? Math.max(0, amount / goal) : 0;
  return Math.min(share * 6, FLOOR + (GOAL_LEVEL - FLOOR) * share, FULL);
}
