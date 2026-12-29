// Followers of a relative time and the one timer they share. Browser only.
import { relativeTimeOf, timeOf, write } from "./format.ts";
import type { Moment, RelativeTimeFormatOptions } from "./format.ts";

interface Follower {
  readonly date: Moment;
  readonly options: RelativeTimeFormatOptions;
  readonly onChange: (text: string) => void;
  /** How far this clock is behind the server's. */
  readonly behind: number;
  text: string | undefined;
  due: number;
}

export interface FollowRelativeTimeOptions extends RelativeTimeFormatOptions {
  /** The server's clock when it rendered. A reader whose clock runs behind it never sees a past date as a future one. */
  now?: Moment;
}

const followers = new Set<Follower>();
let timer: ReturnType<typeof setTimeout> | undefined;
let listens = false;
/** `setTimeout` counts in 32 bits. */
const LONGEST = 2 ** 31 - 1;

function look(follower: Follower, now: number): void {
  const relative = relativeTimeOf(follower.date, now + follower.behind, follower.options);
  follower.due = now + Math.max(1, relative.changesIn);
  const text = write(relative, follower.options);
  if (text === follower.text) return;
  follower.text = text;
  follower.onChange(text);
}

function plan(): void {
  clearTimeout(timer);
  timer = undefined;
  if (!followers.size || document.hidden) return;
  let due = Infinity;
  for (const follower of followers) due = Math.min(due, follower.due);
  timer = setTimeout(tick, Math.min(LONGEST, Math.max(0, due - Date.now())));
}

function tick(): void {
  const now = Date.now();
  for (const follower of [...followers]) if (follower.due <= now) look(follower, now);
  plan();
}

function onVisibility(): void {
  if (document.hidden) plan();
  else tick();
}

/**
 * Calls `onChange` with the text for `date` now and every time it changes. Returns the stop function. All followers of the
 * page share one timer. Browser only: call it from a client effect.
 */
export function followRelativeTime(date: Moment, onChange: (text: string) => void, options: FollowRelativeTimeOptions = {}): () => void {
  if (Number.isNaN(timeOf(date))) return () => {};
  const behind = options.now === undefined ? 0 : Math.max(0, timeOf(options.now) - Date.now()) || 0;
  const follower: Follower = { date, options, onChange, behind, text: undefined, due: 0 };
  followers.add(follower);
  if (!listens) {
    listens = true;
    document.addEventListener("visibilitychange", onVisibility);
  }
  look(follower, Date.now());
  plan();
  return () => {
    if (!followers.delete(follower)) return;
    if (!followers.size) {
      document.removeEventListener("visibilitychange", onVisibility);
      listens = false;
    }
    plan();
  };
}
