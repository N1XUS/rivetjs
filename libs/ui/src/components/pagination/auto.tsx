import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { computed } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { hasLiveProp } from "../../utils/live.tsx";
import { keepFocusIn } from "./keep-focus.ts";
import {
  PaginationLink,
  PaginationNext,
  PaginationNextIcon,
  PaginationPrevious,
  PaginationPreviousIcon,
} from "./links.tsx";
import { movePages } from "./pagination-motion.ts";
import { PaginationContent, PaginationEllipsis, PaginationItem } from "./parts.tsx";
import { clampPage, onlyIn, paginationPlaces } from "./places.ts";
import type { PaginationRangeItem } from "./places.ts";
import type { PaginationAutoProps } from "./props.ts";

/** How many pages the button in a gap goes. */
const JUMP = 5;

/** The whole row for a number of pages: Previous, the numbers with their gaps, Next. */
export const PaginationAuto = (props: PaginationAutoProps): JSX.Element => {
  /** A plain number that can change, as an accessor: the state then follows it. */
  const pageOf = (): number => props.page as number;
  const isLiveNumber = hasLiveProp(props, ["page"]) && typeof props.page === "number";
  const state = controllable(isLiveNumber ? pageOf : props.page, props.defaultPage ?? 1, props.onPageChange);
  /** How many pages there are. */
  const total = (): number => props.total ?? 1;
  /** The page that shows. One outside of 1 to `total` is moved to the end it is beyond, and the arrows go on from there. */
  const current = (): number => clampPage(state.value(), total());
  /** Asks for a page, or for the one at the end it is beyond. */
  const goTo = (page: number): void => setControlledValue(state, clampPage(page, total()));
  /** Goes over a gap, five pages back or on. */
  const jump = (button: Element, item: PaginationRangeItem): void => {
    const row = button.closest("ul");
    goTo(current() + (item === "start-ellipsis" ? -JUMP : JUMP));
    keepFocusIn(row);
  };
  /** The name of the button in a gap, which has only dots to show. */
  const jumpLabel = (item: PaginationRangeItem): string =>
    item === "start-ellipsis"
      ? (props.jumpBackLabel ?? "Five pages back")
      : (props.jumpForwardLabel ?? "Five pages forward");

  const places = computed(() => paginationPlaces(current(), total(), props.siblings, props.boundaries));
  // Before the numbers: its effect has to run while the old page is still there.
  const list =
    typeof document === "undefined" ? undefined : movePages(current, () => props.isAnimated !== false);
  return (
    <PaginationContent ref={list as never}>
      <PaginationItem>
        <PaginationPrevious isDisabled={current() <= 1} onPress={() => goTo(current() - 1)}>
          <PaginationPreviousIcon />
          <span>{props.previousLabel ?? "Previous"}</span>
        </PaginationPrevious>
      </PaginationItem>
      <For each={() => places().all} by={(item: PaginationRangeItem) => item}>
        {(item: () => PaginationRangeItem) => (
          <PaginationItem data-only={onlyIn(places(), item())}>
            {typeof item() === "number" ? (
              <PaginationLink isActive={item() === current()} onPress={() => goTo(item() as number)}>
                {item()}
              </PaginationLink>
            ) : (
              <PaginationLink
                aria-label={jumpLabel(item())}
                class="pagination__link--jump"
                data-slot="pagination-jump"
                onPress={(event) => jump(event.target, item())}
              >
                <PaginationEllipsis />
              </PaginationLink>
            )}
          </PaginationItem>
        )}
      </For>
      <PaginationItem>
        <PaginationNext isDisabled={current() >= total()} onPress={() => goTo(current() + 1)}>
          <span>{props.nextLabel ?? "Next"}</span>
          <PaginationNextIcon />
        </PaginationNext>
      </PaginationItem>
    </PaginationContent>
  );
};
