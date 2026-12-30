// What `Badge` and `Chip` have in common: a small colored mark, and the text in it that gets a class of its own.
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "./compose.tsx";
import type { DOMRenderProps } from "./dom.tsx";
import { dom } from "./dom.tsx";
import { splitLive } from "./live.tsx";
import { withLabel } from "./with-label.tsx";

/** The class of one part, as `tv` hands it out. */
type SlotClass = (args?: { class?: string }) => string;

/** The classes of the two parts that every mark has. */
type MarkSlots = Record<"base" | "label", SlotClass>;

/** The props that decide how a mark looks. `null` stands for "not given": a page from the server cannot write down `undefined`. */
interface MarkLook {
  /** What the mark means, from neutral to danger. */
  color: string;
  /** The corner on which the mark sits, for a mark that sits on one. */
  placement: string | null;
  /** How large the mark and its text are. */
  size: string | null;
  /** How strongly the mark stands out. */
  variant: string;
}

/** What a mark shares with its label. Plain data, so that it can be sent with a page from the server. */
interface MarkContextValue extends MarkLook {
  /** Which component the mark is: a label takes its look only from a mark of its own kind. */
  kind: string;
}

/** Connects a mark with its label. `null` for a label that stands outside of a mark. */
const MarkContext = createContext<MarkContextValue | null>(null);

/** What tells one kind of mark from another. */
interface MarkSetup<L extends Partial<MarkLook>> {
  /** The name of the mark in the page, such as `chip`. */
  kind: string;
  /** How the mark looks when the app says nothing. */
  defaults: MarkLook;
  /** Gives the classes for one look. */
  slotsFor: (look: L) => MarkSlots;
}

/** Props of our own for the text in a mark. */
export interface MarkLabelProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<E, undefined> {
  /** The text of the mark, a word or two. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the text, together with everything a `span` takes. */
export type MarkLabelSpanProps = MarkLabelProps & Omit<JSX.IntrinsicElements["span"], keyof MarkLabelProps>;

/** Makes the text in a mark: `markLabel(CHIP)`. Plain text gets it by itself, text from a signal needs it written out. */
export const markLabel =
  <L extends Partial<MarkLook>>(setup: MarkSetup<L>) =>
  <E extends keyof JSX.IntrinsicElements = "span">(props: MarkLabelProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
    const [local, rest] = splitLive(props as MarkLabelSpanProps, ["class"]);
    const mark = useContext(MarkContext);

    // Untracked: a live class would hold on to the children, which a page from the server cannot write down.
    const base = untrack(() => (mark?.kind === setup.kind ? setup.slotsFor(mark as MarkLook as L).label : undefined));
    return <dom.span class={composeSlotClassName(base, local.class)} data-slot={`${setup.kind}-label`} {...rest} />;
  };

/** Props of our own for a mark, whatever it looks like. */
export interface MarkRootProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<E, undefined> {
  /** A word or two, with an icon on either side if you like. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Every prop of a mark, as its body reads them. */
type MarkBodyProps = MarkRootProps & Partial<MarkLook> & Omit<JSX.IntrinsicElements["span"], "color" | keyof MarkRootProps>;

/** Makes the mark itself: `markRoot(CHIP, ChipLabel)`. Plain text in it is put into the label. */
export const markRoot =
  <L extends Partial<MarkLook>>(setup: MarkSetup<L>, Label: (props: { children?: Content }) => JSX.Element) =>
  (props: MarkBodyProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class", "color", "placement", "size", "variant"]);
    /** One prop of the look: what the app gives, else what this kind of mark has. */
    const lookOf = <K extends keyof MarkLook>(key: K): MarkLook[K] => (local[key] === undefined ? setup.defaults[key] : (local[key] as MarkLook[K]));
    const mark: MarkContextValue = {
      kind: setup.kind,
      get color() {
        return lookOf("color");
      },
      get placement() {
        return lookOf("placement");
      },
      get size() {
        return lookOf("size");
      },
      get variant() {
        return lookOf("variant");
      },
    };

    /** The mark, made inside of the provider so that its label finds the context. */
    const content = () => (
      <dom.span {...rest} class={composeSlotClassName(setup.slotsFor(mark as MarkLook as L).base, local.class)} data-slot={setup.kind}>
        {withLabel(local.children, Label)}
      </dom.span>
    );

    return (
      <Provider token={MarkContext} value={mark}>
        {content()}
      </Provider>
    );
  };
