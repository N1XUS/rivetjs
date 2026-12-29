// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).

/** The modifiers by their names in a `KeyboardEvent`. Anything else in a hotkey is an `event.code`. */
const MODIFIERS = ["altKey", "ctrlKey", "metaKey", "shiftKey"] as const;

/** Focuses the region when somebody presses the hotkey anywhere on the page. The listener ends with `signal`. */
export function focusOnHotkey(region: HTMLElement, hotkey: string[], signal: AbortSignal): void {
  /** Keeps the combination from the browser, which may have an own use for it. */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (!isHotkey(event, hotkey)) return;
    event.preventDefault();
    region.focus();
  };
  region.ownerDocument.addEventListener("keydown", onKeyDown, { signal });
}

/** Whether exactly the keys of the hotkey are down. An empty hotkey is never pressed. */
function isHotkey(event: KeyboardEvent, hotkey: string[]): boolean {
  if (hotkey.length === 0) return false;
  const codes = hotkey.filter((key) => !(MODIFIERS as readonly string[]).includes(key));
  return (
    MODIFIERS.every((modifier) => event[modifier] === hotkey.includes(modifier)) &&
    codes.every((code) => event.code === code)
  );
}
