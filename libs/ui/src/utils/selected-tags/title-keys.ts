/** Connects the button above a narrowed list with the keys pressed in the list. */
export interface TitleKeys {
  /** Takes the few keys that move between the list and the button. Give it every key of the page first. */
  onKeyDown(event: KeyboardEvent): void;
  /** Remembers where the focus came from. The text field of the list keeps its ring meanwhile. */
  onFocus(event: FocusEvent): void;
  /** Takes the mark off the text field again, also when the button goes away. */
  onBlur(): void;
  /** Gives the focus back to where it was before the button. */
  goBack(): void;
}

/** Keys that lead from the button back into the list. */
const BACK = new Set(["Tab", "ArrowDown", "Escape"]);

/** Finds the row the keys work on: the focused one, or the one a text field points at. */
function currentRow(focused: Element): Element | null {
  const id = focused.getAttribute("aria-activedescendant");
  return id ? focused.ownerDocument.getElementById(id) : focused;
}

/** Tells whether the key leads from the list or its text field to the button in the same panel. */
function leadsToButton(key: string, focused: Element, panel: Element): boolean {
  const list = panel.querySelector("[role=listbox]");
  if (!list || !(panel.contains(focused) || focused.getAttribute("aria-controls") === list.id)) return false;
  return key === "Tab" || (key === "ArrowUp" && currentRow(focused) === list.querySelector("[role=option]"));
}

/**
 * Lets the keyboard reach the button above a narrowed list: Tab from anywhere, or ArrowUp from the first row.
 * The list keeps both keys to itself, so they are taken before it sees them.
 */
export function createTitleKeys(getButton: () => HTMLElement | null | undefined): TitleKeys {
  let cameFrom: HTMLElement | null = null;
  /** The panel in which the title and the list stand. */
  const panelOf = (button: HTMLElement): HTMLElement => button.parentElement!.parentElement!;
  /** Gives the focus back, to the list itself when the row it came from is gone. */
  const goBack = (): void => {
    const button = getButton();
    if (!button || button.ownerDocument.activeElement !== button) return;
    if (cameFrom?.isConnected) cameFrom.focus();
    else panelOf(button).querySelector<HTMLElement>("[role=listbox]")?.focus();
  };
  return {
    goBack,
    /** Moves the focus and keeps the key from everybody else. */
    onKeyDown: (event) => {
      const button = getButton();
      const focused = button?.ownerDocument.activeElement;
      if (!button || !focused) return;
      const isBack = focused === button;
      if (isBack ? !BACK.has(event.key) : !leadsToButton(event.key, focused, panelOf(button))) return;
      event.preventDefault();
      event.stopPropagation();
      if (isBack) goBack();
      else button.focus();
    },
    /** Marks the text field the focus came from. */
    onFocus: (event) => {
      cameFrom = event.relatedTarget as HTMLElement | null;
      if (cameFrom?.matches("input")) cameFrom.dataset.focusInList = "";
    },
    /** Takes the mark off again. */
    onBlur: () => {
      delete cameFrom?.dataset.focusInList;
    },
  };
}
