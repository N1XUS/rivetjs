import { buttonVariants } from "../../../styles/src/components/button/index.ts";
import { lightboxVariants } from "../../../styles/src/components/lightbox/index.ts";
import type { LightboxVariants } from "../../../styles/src/components/lightbox/index.ts";

/** The class of every part of a lightbox, by its name in the stylesheet. */
type LightboxSlots = ReturnType<typeof lightboxVariants>;

const SLOTS: Record<string, LightboxSlots> = {};

/** The classes for one look of the backdrop, made once and kept. */
export const lightboxSlots = (backdrop: LightboxVariants["backdrop"] = "opaque"): LightboxSlots =>
  (SLOTS[backdrop ?? "opaque"] ??= lightboxVariants({ backdrop }));

/** Puts classes in a row and leaves out those that are missing. */
export const join = (...parts: (string | undefined)[]): string => parts.filter(Boolean).join(" ");

/** Classes of a round icon button over the pictures: our `Button`, the look of the lightbox, the place, then the app's. */
export const lightboxButtonClass = (place?: string, ofApp?: string): string =>
  join(
    buttonVariants({ isIconOnly: true, size: "md", variant: "tertiary" }),
    lightboxSlots().button(),
    place,
    ofApp,
  );
