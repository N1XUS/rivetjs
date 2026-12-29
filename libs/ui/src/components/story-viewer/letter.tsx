import type { JSX } from "@rivetjs/runtime/jsx-runtime";

/** Props of the letter that stands in for a picture. */
interface LetterProps {
  /** Classes of the place it stands in. */
  class?: string;
  /** The name whose first letter is shown. */
  name?: string;
  /** Whether the viewer opens out of it, as out of a picture. */
  isFace?: boolean;
}

/** The first letter of a name, in place of a face nobody has given. */
export const Letter = (props: LetterProps): JSX.Element => (
  <span aria-hidden="true" class={props.class} data-letter="" data-story-face={props.isFace ? "" : undefined}>
    {[...(props.name ?? "")][0]?.toLocaleUpperCase()}
  </span>
);
