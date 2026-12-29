import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { MarkdownComponents, Overrides } from "./overrides.ts";

/** Stands for the host of the page, which nobody knows here. */
const OWN_ORIGIN = "https://rivet.invalid";
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/** What an image on the page needs, from the source or for an element of the app. */
export type ImageProps = Parameters<NonNullable<MarkdownComponents["img"]>>[0];

/** Draws an image that does not tell its host which page it stands on. */
export const drawImage = (props: ImageProps): JSX.Element => (
  <img
    class={props.class}
    src={props.src}
    alt={props.alt}
    title={props.title}
    loading="lazy"
    decoding="async"
    referrerPolicy="no-referrer"
  />
);

/**
 * Tells whether an image comes from another host. The browser decides, not the text: `/\\host`, `/<tab>/host` and a space in front all
 * lead to another one. So does any scheme and an address that nobody can read.
 */
function isRemote(src: string): boolean {
  if (SCHEME.test(src)) return true;
  try {
    return new URL(src, OWN_ORIGIN).origin !== OWN_ORIGIN;
  } catch {
    return true;
  }
}

/**
 * Shows the words of an image in place of one from another host. Such an image loads as soon as it is drawn: in the answer of a model it
 * can carry data away, and without a network it is broken.
 */
export const withoutRemoteImages = (overrides: Overrides): MarkdownComponents => ({
  ...overrides,
  /** Draws the image, or only its words when it comes from another host. */
  img(props) {
    if (isRemote(props.src)) return <span data-slot="markdown-image-blocked">{props.alt}</span>;
    return overrides?.img ? overrides.img(props) : drawImage(props);
  },
});
