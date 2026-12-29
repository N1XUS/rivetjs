import { batch, signal } from "@rivetjs/reactivity";
import { navigate, type NavigationInfo } from "@rivetjs/router/client";

export const TABS = { albums: "/demo/music/", artists: "/demo/music/artists/" };
export type Tab = keyof typeof TABS;
/** One page of a stack. The same address may be in it twice, so a page has a key of its own. */
export type Screen = { key: number; path: string };
type Place = { tab: Tab; stack: Screen[] };

/** A file made at build time knows its address without the slash at the end. */
const whole = (path: string) => (path.endsWith("/") ? path : `${path}/`);

/**
 * Two tabs, each with its own stack of pages, over the one history the browser has. Every entry of the history remembers the whole stack
 * it stood for: the browser's back and forward buttons show exactly what was there, also from one tab into the other.
 */
export function createStacks(address: string) {
  let keys = 0;
  const screen = (path: string): Screen => ({ key: keys++, path });
  const roots = { albums: screen(TABS.albums), artists: screen(TABS.artists) };
  /** For an address nobody came to from here: a link, a reload. The list of its tab lies below it. */
  const fresh = (path: string): Place => {
    const tab = path.includes("/artist") ? "artists" : "albums";
    return { tab, stack: path === TABS[tab] ? [roots[tab]] : [roots[tab], screen(path)] };
  };

  const first = fresh(whole(address));
  const tab = signal(first.tab);
  const stacks = {
    albums: signal<Screen[]>(first.tab === "albums" ? first.stack : [roots.albums]),
    artists: signal<Screen[]>(first.tab === "artists" ? first.stack : [roots.artists]),
  };
  const show = (place: Place) =>
    batch(() => {
      tab.set(place.tab);
      stacks[place.tab].set(place.stack);
    });
  const top = (place: Place) => place.stack.at(-1)!;

  /** What the entries of the history stood for, and which one is shown. */
  let trail = [first];
  let at = 0;
  /** Where the next navigation goes, when it is not one page further. */
  let next: Place | undefined;

  return {
    tab,
    stack: (of: Tab) => stacks[of](),
    /** The address a tab is at. */
    path: (of: Tab) => stacks[of]().at(-1)!.path,

    /** Give it to `onNavigate` of the router. */
    follow({ to, type }: NavigationInfo) {
      const path = whole(to.pathname);
      if (type === "back" || type === "forward") {
        const step = type === "back" ? -1 : 1;
        let i = at + step;
        while (trail[i] && top(trail[i]!).path !== path) i += step;
        // From before a reload: what lay below it is not known any more.
        if (!trail[i]) trail = [fresh(path)];
        at = trail.length === 1 ? 0 : i;
      } else {
        const place = next ?? { tab: tab(), stack: [...stacks[tab()](), screen(path)] };
        if (type === "push") at++;
        trail = [...trail.slice(0, at), place];
      }
      next = undefined;
      show(trail[at]!);
    },

    /** The page above `depth` has left. */
    back(depth: number) {
      const below: Place = { tab: tab(), stack: stacks[tab()]().slice(0, depth + 1) };
      show(below);
      const before = trail[at - 1];
      // The entry before this one has the address of the page below: the usual way. It may have stood for the other tab, now for this one.
      if (before && top(before).path === top(below).path) {
        trail[at - 1] = below;
        return history.back();
      }
      // After a change of tabs, or a link from outside, something else lies there, or nothing.
      next = below;
      // `SwipeBack` looks after the focus.
      void navigate(top(below).path, { replace: true, focus: false });
    },

    /** A click on the link of a tab: where it was left, or back to its list when it is on show. */
    pick(to: Tab, event: MouseEvent) {
      const place: Place = { tab: to, stack: to === tab() ? [roots[to]] : stacks[to]() };
      if (top(place).path !== whole(location.pathname)) return void (next = place);
      // Both tabs are at the same page: the address stays.
      event.preventDefault();
      trail[at] = place;
      show(place);
    },
  };
}
export type Stacks = ReturnType<typeof createStacks>;
