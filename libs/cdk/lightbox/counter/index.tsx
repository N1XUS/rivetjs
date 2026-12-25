// Ported from yet-another-react-lightbox (src/plugins/counter/Counter.tsx, v3.32.2), MIT, © Igor Danchenko.
// Rivet: a part (`<LightboxCounter />`, position it with CSS) instead of a controller-level module; `aria-hidden` like
// YARL (the slide group label "k of n" already announces the position). `loading` stands beside the numbers while the picture is slow,
// `motion` changes the numbers.
import { Show, clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";
import { renderSlot } from "@rivetjs/runtime/slot";
import type { StyleObject } from "@rivetjs/runtime/style";
import type { ValueMotion } from "../../value-motion/index.ts";
import { useLightbox } from "../index.tsx";
import { lightboxIndex, lightboxSlides } from "../state.ts";

export interface LightboxCounterProps {
  /** @default "rv-LightboxCounter" */
  class?: string;
  style?: StyleObject;
  /** Text between the index and the total. @default "/" */
  separator?: string;
  /** Shown beside the numbers while the picture has been loading for half a second. Without it the picture shows it itself. */
  loading?: Content;
  /** How the numbers change: `attachValueMotion` of `@rivetjs/cdk/value-motion`. */
  motion?: ValueMotion;
}

/** Slide counter `index / total` (YARL Counter). Renders nothing for an empty lightbox. */
export function LightboxCounter(props: LightboxCounterProps) {
  const state = useLightbox();
  const cls = props.class ?? "rv-LightboxCounter",
    style = props.style,
    separator = props.separator ?? "/",
    { loading, motion } = props;
  if (loading !== undefined) state.hasSlowMark = true;
  const numbers = ref<HTMLSpanElement>();
  if (motion)
    clientEffect(
      () => {
        const element = numbers();
        if (!element) return;
        const moving = motion(element);
        return () => moving.destroy();
      },
      { when: "interaction" },
    );
  return (
    <div class={cls} style={style as never} aria-hidden="true" data-lightbox-counter="" hidden={lightboxSlides(state).length === 0}>
      <span ref={numbers}>{`${lightboxIndex(state) + 1} ${separator} ${lightboxSlides(state).length}`}</span>
      {loading === undefined ? null : (
        <Show when={state.isSlow}>
          {() => (
            <span class="rv-LightboxCounterLoading" data-lightbox-slow="">
              {renderSlot(loading)}
            </span>
          )}
        </Show>
      )}
    </div>
  );
}
