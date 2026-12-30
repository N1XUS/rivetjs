/** What the part around hands down, or an error that says where the part belongs: `inside(useContext(DeckContext), part, "CardDeck")`. */
export function inside<T>(given: T | null | undefined, part: string, around: string): T {
  if (!given) throw new Error(`${part} outside ${around}`);
  return given;
}
