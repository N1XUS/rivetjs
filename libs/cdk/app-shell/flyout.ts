import { moveFocus } from "../gestures/focus.ts";
import { isPointInSafeArea } from "../overlay/safe-area.ts";
import { createFlyoutPanel, type FlyoutPanel } from "./flyout-panel.ts";
import { createHeading } from "./heading.ts";
import { fillMore, pressOriginal } from "./more.ts";
import { partOf, partSelector, rowOf, wordsIn } from "./parts.ts";

/** Ms a pointer rests on a row before something comes out, so a pointer on its way through opens nothing. */
const REST = 90;
/** Ms a row on the way to the pages waits for the next step of the pointer before it takes over. */
const ON_WAY = 200;
/** Ms it stays after the pointer has left, to get from the row into it. */
const LEAVE = 180;

/** What the flyout needs to know of the shell. */
export interface FlyoutOptions {
  /** Whether the menu shows icons only, so that names and pages stand beside them. */
  isRail: () => boolean;
  /** Whether the links stand on top; their pages come out below them, and their names can be read. */
  isTop: () => boolean;
  /** Called when a row has got its name or pages beside it, which gives those pages a place in the layout. */
  onShow: () => void;
  /** Called with an item without pages whose name should be read beside its icon, and with nothing when it should go. */
  onName?: ((item: HTMLElement | undefined, name: string) => void) | undefined;
}

/** Names and pages beside the icons of a shut menu. */
export interface Flyout {
  /** Whether something is shown at the moment. */
  isOpen: () => boolean;
  /** Shuts it, for example before the menu changes; `isQuiet` without a way. */
  close: (isQuiet?: boolean) => void;
  /** Takes the size its pages have now; call it when some of them came out or went in, after their way has begun. */
  fit: () => void;
  /** Stops listening and shuts it. */
  destroy: () => void;
}

/** An event with the function that answers it. */
type Answer = readonly [type: string, answer: (event: never) => void, isEarly?: boolean];

/** Shows the names and pages of rows for which the menu has no room, for a mouse, a finger and the keyboard. */
export function attachFlyout(
  root: HTMLElement,
  { isRail, isTop, onShow, onName }: FlyoutOptions,
): Flyout | undefined {
  const menu = partOf(root, "menu") ?? partOf(root, "nav");
  const panel: FlyoutPanel | undefined = createFlyoutPanel(root, isTop);
  if (!menu || !panel) return undefined;
  /** The item whose name or pages are shown, and whether a press keeps them there. */
  let open: HTMLElement | undefined;
  let isKept = false;
  let timer = 0;
  /** Whether that timer shuts it; a pointer that goes on outside must not put it off. */
  let isLeaving = false;
  const heading = createHeading();

  /** Tells whether rows need this help now. */
  const isNeeded = (): boolean => isRail() || isTop();

  /** Finds the outermost item an event came from. */
  function itemAt(target: EventTarget | null): HTMLElement | undefined {
    const row = target instanceof Element ? target.closest(partSelector("row")) : null;
    const item = row?.closest<HTMLElement>(partSelector("item"));
    return item && menu!.contains(item) && !item.parentElement!.closest(partSelector("item"))
      ? item
      : undefined;
  }

  /** Finds the pages of an item. */
  const branchOf = (item: HTMLElement): HTMLElement | null => partOf(item, "branch");

  /** Tells a screen reader whether the pages of the open item can be seen, or gives the word back to the page. */
  function tell(item: HTMLElement, isShown: boolean): void {
    const row = branchOf(item) && rowOf(item);
    if (!row?.hasAttribute("aria-expanded")) return;
    const kept = row.getAttribute("data-expanded") ?? row.getAttribute("aria-expanded")!;
    row.setAttribute("aria-expanded", isShown ? "true" : kept);
    if (isShown) row.setAttribute("data-expanded", kept);
    else row.removeAttribute("data-expanded");
  }

  /** Shows what belongs to an item, if there is something the menu does not say itself. */
  function show(item: HTMLElement): void {
    stay();
    const row = rowOf(item);
    const branch = branchOf(item);
    if (!row || item === open) return;
    if (!branch && (isTop() || row.getAttribute("aria-expanded") === "true")) return close();
    const words = wordsIn(row)[0] ?? row;
    if (open) letGo(open);
    open = item;
    const name = words.textContent!.trim();
    if (!branch) {
      panel!.hide();
      return onName?.(item, name);
    }
    fillMore(item);
    panel!.show({ row, branch, name: isTop() ? undefined : name });
    tell(item, true);
    onShow();
  }

  /** Takes back what was said about an item: that its pages are out, or its name. */
  function letGo(item: HTMLElement): void {
    if (branchOf(item)) tell(item, false);
    else onName?.(undefined, "");
  }

  /** Shuts it and forgets what kept it. */
  function close(isQuiet = false): void {
    stay();
    isKept = false;
    if (!open) return;
    letGo(open);
    open = undefined;
    panel!.hide(isQuiet);
  }

  /** Does something in a moment, and only the last thing asked for. */
  function soon(action: () => void, ms: number): void {
    clearTimeout(timer);
    isLeaving = action === close;
    timer = window.setTimeout(action, ms);
  }

  /** Goes on with a mouse to the next row, also from pages that a press had kept out. */
  function moveOn(item: HTMLElement): void {
    isKept = false;
    show(item);
  }

  /** Keeps what is shown, whatever was about to happen. */
  function stay(): void {
    clearTimeout(timer);
    isLeaving = false;
  }

  /** Shuts it in a moment, unless a press keeps it. */
  function leave(): void {
    if (!isKept && !isLeaving) soon(close, LEAVE);
  }

  /** Follows a mouse from row to row. */
  function onOver(event: PointerEvent): void {
    if (event.pointerType === "touch" || !isNeeded()) return;
    heading.follow(event);
    const target = event.target as Element;
    const item = itemAt(target);
    if (open && (item === open || panel!.contains(target))) stay();
    else if (item) soon(() => moveOn(item), isComing() ? ON_WAY : REST);
    else if (open) followOutside(event);
  }

  /** Follows a mouse on its way to the pages: across other rows, and over the room between. */
  function onMove(event: PointerEvent): void {
    if (event.pointerType === "touch" || !open || !isNeeded()) return;
    heading.follow(event);
    const target = event.target as Element;
    const item = itemAt(target);
    if (item === open || panel!.contains(target)) return;
    if (!item) followOutside(event);
    else if (isComing()) soon(() => moveOn(item), ON_WAY);
  }

  /** Tells whether the pointer is heading for pages that are out. */
  const isComing = (): boolean => !!open && !!branchOf(open) && heading.isToward(panel!.box());

  /** Keeps the pages while the pointer is between them and their row, and lets them go elsewhere. */
  function followOutside({ clientX: x, clientY: y }: PointerEvent): void {
    const isBetween =
      !!branchOf(open!) && isPointInSafeArea({ x, y }, rowOf(open!)!.getBoundingClientRect(), panel!.box());
    if (isBetween) stay();
    else leave();
  }

  /** Shuts it when the pointer has left the shell. */
  function onLeave(): void {
    if (open) leave();
    else stay();
  }

  /** Tells whether a press on a row leads to another page. A finger cannot hover, so its first tap shows the pages instead. */
  const isLeading = (item: HTMLElement, event: MouseEvent): boolean =>
    rowOf(item)!.hasAttribute("href") && (open === item || (event as PointerEvent).pointerType !== "touch");

  /** Opens the pages of a row; the page behind it must not fold a branch that nobody sees. */
  function onClick(event: MouseEvent): void {
    if (!isNeeded()) return;
    if (pressOriginal(event)) return closeAfterLink(event);
    const item = itemAt(event.target);
    if (!item) return panel!.contains(event.target as Element) ? closeAfterLink(event) : undefined;
    if (!branchOf(item)) return close();
    if (isLeading(item, event)) return show(item);
    event.preventDefault();
    event.stopPropagation();
    if (open === item && isKept) return close();
    show(item);
    isKept = true;
  }

  /** Shuts it once one of its pages has been chosen. */
  function closeAfterLink(event: MouseEvent): void {
    if ((event.target as Element).closest("a[href]")) close();
  }

  /** Shuts it when somebody presses elsewhere. */
  function onPress(event: PointerEvent): void {
    const target = event.target as Element;
    if (open && !panel!.contains(target) && itemAt(target) !== open) close();
  }

  /** Shows a name for the keyboard. */
  function onFocus(event: FocusEvent): void {
    const target = event.target as Element;
    if (!isNeeded() || panel!.contains(target)) return;
    const item = itemAt(target);
    if (item && target.matches(":focus-visible")) show(item);
    else if (!item && !isKept) close();
  }

  /** Names the key that leads from a row to where its pages are. */
  function forwardKey(): string {
    if (isTop()) return "ArrowDown";
    return getComputedStyle(root).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
  }

  /** Goes from a row into its pages and back. */
  function onKey(event: KeyboardEvent): void {
    if (!open || !isNeeded()) return;
    const row = rowOf(open)!;
    const isInside = !!branchOf(open)?.contains(event.target as Node);
    const forward = forwardKey();
    if (event.key === "Escape") {
      if (isInside) moveFocus(row);
      close();
    } else if (event.key === forward && !isInside && branchOf(open)) {
      isKept = true;
      moveFocus(branchOf(open)!.querySelector<HTMLElement>("a[href], button"));
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }

  const page = root.ownerDocument;
  const answers: readonly Answer[] = [
    ["pointerover", onOver],
    ["pointermove", onMove],
    ["pointerleave", onLeave],
    ["focusin", onFocus],
    ["click", onClick, true],
    ["keydown", onKey, true],
  ];
  for (const [type, answer, isEarly] of answers)
    root.addEventListener(type, answer as EventListener, isEarly);
  page.addEventListener("pointerdown", onPress, true);
  return {
    /** Tells whether something is shown at the moment. */
    isOpen: () => !!open,
    close,
    fit: panel.fit,
    /** Leaves the rows to themselves. */
    destroy() {
      close(true);
      for (const [type, answer, isEarly] of answers)
        root.removeEventListener(type, answer as EventListener, isEarly);
      page.removeEventListener("pointerdown", onPress, true);
    },
  };
}
