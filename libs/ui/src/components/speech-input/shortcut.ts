/** `mod+shift+d` → `Meta+Shift+D Control+Shift+D`: the page is rendered before anyone knows the system. */
export const ariaShortcut = (shortcut: string | undefined): string | undefined => {
  if (!shortcut) return undefined;
  const keys = shortcut.split("+").map((key) => key.charAt(0).toUpperCase() + key.slice(1));
  if (!keys.includes("Mod")) return keys.join("+");
  /** Writes the keys with the one that this system has for `mod`. */
  const written = (mod: string): string => keys.map((key) => (key === "Mod" ? mod : key)).join("+");
  return `${written("Meta")} ${written("Control")}`;
};
