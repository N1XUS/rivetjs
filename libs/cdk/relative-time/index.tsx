// Relative time: "3 minutes ago" in the reader's language, kept current by one timer for the whole page.
// Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - `relativeTimeOf` / `formatRelativeTime` are pure: the server and the browser print the same text for the same `now`.
// - `followRelativeTime` (follow.ts) sleeps until the first text of the page changes: a page of day-old dates wakes once a day, not every
//   second. A hidden tab has no timer; it catches up when it is shown again.
export { followRelativeTime } from "./follow.ts";
export type { FollowRelativeTimeOptions } from "./follow.ts";
export { formatRelativeTime, relativeTimeOf } from "./format.ts";
export type { Moment, RelativeTimeFormatOptions, RelativeTimeOptions, RelativeTimeUnit, RelativeTimeValue } from "./format.ts";
