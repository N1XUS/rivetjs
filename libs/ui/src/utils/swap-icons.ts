// An icon that is replaced in its cell (a folder that opens) fades into the next one: the old one goes while the new one grows into its
// place. Whoever renders the cell knows nothing about it: the page says which elements came and went.

import { cloneWithoutIds } from "@rivetjs/cdk/gestures";

/** `cell` is the selector of the elements an icon stands in, alone or in a wrapper of its own. */
export function swapIcons(root: HTMLElement, cell: string, isAnimated: () => boolean): { destroy(): void } {
  const observer = new MutationObserver((records) => {
    if (!isAnimated() || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gone = new Map<Element, Element>();
    const come = new Set<Element>();
    for (const { target, removedNodes, addedNodes } of records) {
      if (!(target instanceof HTMLElement) || !target.closest(cell)) continue;
      const old = [...removedNodes].find((node) => node instanceof Element && !node.hasAttribute("data-icon-was"));
      if (old && !gone.has(target)) gone.set(target, old as Element);
      if ([...addedNodes].some((node) => node instanceof Element)) come.add(target);
    }
    for (const [at, old] of gone) {
      const next = at.firstElementChild;
      if (!come.has(at) || !next || next === old || !at.isConnected) continue;
      for (const last of at.querySelectorAll(":scope > [data-icon-was]")) last.remove();
      // An icon next to something else has no cell of its own to fade in.
      if (at.childElementCount > 1) continue;
      // A copy: the app may put the same element back at the next press.
      const was = cloneWithoutIds(old) as HTMLElement | SVGElement;
      was.setAttribute("data-icon-was", "");
      was.setAttribute("aria-hidden", "true");
      was.style.position = "absolute";
      at.append(was);
      was.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" }).onfinish = () => was.remove();
      next.animate([{ opacity: 0, scale: 0.8 }, { opacity: 1, offset: 0.4 }, { scale: 1 }], { duration: 260, easing: "cubic-bezier(.2,0,0,1)" });
    }
  });
  observer.observe(root, { childList: true, subtree: true });
  return { destroy: () => observer.disconnect() };
}
