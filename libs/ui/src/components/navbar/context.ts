import { useLayoutContext } from "../app-layout/context.ts";

/** What `useNavbar` hands to the parts of an app inside a bar. */
export interface NavbarControls {
  /** Whether the links lie open over the page of a phone. */
  isMenuOpen: () => boolean;
  /** Opens or shuts the links of a phone. */
  setMenuOpen: (isOpen: boolean) => void;
}

/** Reads and moves the links of a phone from anywhere inside a bar. Throws outside of one. */
export function useNavbar(): NavbarControls {
  const { isOpenOver } = useLayoutContext("useNavbar").state.menu;
  return {
    /** Says whether the links lie open right now. */
    isMenuOpen: () => isOpenOver(),
    /** Opens or shuts the links of a phone. */
    setMenuOpen: (isOpen) => isOpenOver.set(isOpen),
  };
}
