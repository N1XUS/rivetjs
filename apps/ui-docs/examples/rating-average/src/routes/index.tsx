// Rivet-authored Rating demo: a vote moves the average.
import { computed, signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Rating } from "@rivetjs/ui/rating";

export const head = { title: "Rating: your vote and the average" };

// #region demo
const REVIEWS = 8;
const STARS = 38;

export function Average() {
  const mine = signal(0);
  const count = computed(() => REVIEWS + (mine() ? 1 : 0));
  const average = computed(() => (STARS + mine()) / count());
  return (
    <section class="flex w-full max-w-sm flex-col gap-5 rounded-3xl bg-surface p-5 shadow-surface">
      <div class="flex items-center gap-3">
        <span id="average" class="text-4xl font-semibold">
          <AnimatedNumber value={average} minimumFractionDigits={1} maximumFractionDigits={1} />
        </span>
        <div class="flex flex-col gap-1">
          <Rating isReadOnly value={average} />
          <span id="count" class="text-xs text-muted">
            <AnimatedNumber value={count} /> reviews
          </span>
        </div>
      </div>
      <div class="flex flex-col gap-1">
        <span id="vote-label" class="text-sm font-medium">
          Your rating
        </span>
        <Rating id="vote" value={mine} aria-labelledby="vote-label" />
      </div>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Average />
    </div>
  );
}
