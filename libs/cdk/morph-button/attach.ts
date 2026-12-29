import { createMorph } from "./morph.ts";
import { createParts } from "./parts.ts";
import { attachPull } from "./pull.ts";
import type { MorphButtonController, MorphButtonOptions } from "./types.ts";

/** Lets a button go through its work, a failure or a tick, and become a card, in the markup described in CLAUDE.md. */
export function attachMorphButton(
  root: HTMLElement,
  options: MorphButtonOptions = {},
): MorphButtonController {
  const page = root.ownerDocument;
  const view = page.defaultView!;
  const parts = createParts(root);

  /** Closes the card, or asks the app to. `false` from it: the card stays. */
  const close = (): unknown => {
    if (options.onStatusChange) return options.onStatusChange("idle");
    morph.go("idle");
    return undefined;
  };

  const pull = attachPull(parts, {
    canStart: () => morph.status() === "card",
    smallest: () => morph.smallest(),
    onRelease: close,
  });
  const morph = createMorph(parts, options, pull);

  /** Closes the card with Escape, when the person is in it. */
  const key = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || event.defaultPrevented || morph.status() !== "card") return;
    const active = page.activeElement;
    // Safari focuses nothing on a click: then the card is what the person is on.
    const isElsewhere = active !== null && active !== page.body && !root.contains(active);
    if (isElsewhere) return;
    event.preventDefault();
    close();
  };

  page.addEventListener("keydown", key);
  view.addEventListener("resize", morph.resize);

  const controller: MorphButtonController = {
    get status() {
      return morph.status();
    },
    get isMoving() {
      return morph.isMoving();
    },
    go: morph.go,
    progress(value) {
      const status = morph.status();
      if (status !== "done") morph.progress.show(value, status === "pending");
    },
    press: pull.press,
    key,
    destroy() {
      page.removeEventListener("keydown", key);
      view.removeEventListener("resize", morph.resize);
      morph.destroy();
    },
  };
  return controller;
}
