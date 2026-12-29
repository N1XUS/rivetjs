/** Takes the first letter of the first and of the last word: "Ines Maria Halloran" gives "IH". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/);
  const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words;

  return ends.map(firstLetter).join("").toUpperCase();
}

/** Takes one whole letter, also where a letter needs two units of text. */
function firstLetter(word: string): string {
  return [...word][0] ?? "";
}
