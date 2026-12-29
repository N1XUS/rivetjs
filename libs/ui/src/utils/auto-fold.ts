// A card that is open while something works in it, and folds by itself a moment after it went well. It does not fold when somebody has
// pressed the head in between, has the focus or a selection inside, or when it did not go well. The next run opens it again.
// The signal and the effect stand in the component, where a resumed page finds them: `clientEffect(() => fold.follow(), …)`.
import { untrack, type Signal } from "@rivetjs/reactivity";

/** `over`: it ended in a way somebody should see. */
export type RunPhase = "working" | "passed" | "over";

export interface AutoFoldOptions {
  /** Open or not, while the app does not say so. */
  own: Signal<boolean>;
  /** What the app says: a value, an accessor or a two-way signal. */
  given: () => boolean | Signal<boolean> | (() => boolean) | undefined;
  onChange: (isExpanded: boolean) => void;
  phase: () => RunPhase;
  /** The part that folds. */
  content: () => Element | null | undefined;
  /** Milliseconds from the end to the fold. */
  delay: number;
  isEnabled: () => boolean;
}

export interface AutoFold {
  isExpanded: () => boolean;
  /** Somebody pressed the head. */
  toggle: (isExpanded: boolean) => void;
  /** Reads the phase and acts when it is another one. */
  follow: () => void;
  stop: () => void;
}

const isInUse = (content: Element | null | undefined): boolean => {
  if (!content) return false;
  const selection = document.getSelection();
  return content.contains(document.activeElement) || (!!selection && !selection.isCollapsed && content.contains(selection.anchorNode));
};

export function autoFold({ own, given, onChange, phase, content, delay, isEnabled }: AutoFoldOptions): AutoFold {
  const isExpanded = (): boolean => {
    const value = given();
    return (typeof value === "function" ? value() : value) ?? own();
  };
  const set = (next: boolean): void =>
    untrack(() => {
      if (isExpanded() === next) return;
      const value = given();
      if (value === undefined) own.set(next);
      else if (typeof value === "function" && "set" in value) value.set(next);
      onChange(next);
    });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = untrack(phase);
  let isTouched = false;
  const stop = (): void => clearTimeout(timer);
  return {
    isExpanded,
    toggle(next) {
      stop();
      isTouched = true;
      set(next);
    },
    follow() {
      const next = phase();
      if (next === last) return;
      last = next;
      stop();
      if (next === "working") {
        isTouched = false;
        if (untrack(isEnabled)) set(true);
      } else if (next === "passed" && untrack(isEnabled) && !isTouched) {
        timer = setTimeout(() => {
          if (!isTouched && !untrack(() => isInUse(content()))) set(false);
        }, delay);
      }
    },
    stop,
  };
}
