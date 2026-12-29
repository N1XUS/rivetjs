import { ownPart } from "@rivetjs/cdk/gestures";
import { attachTicketStub } from "@rivetjs/cdk/ticket-stub";
import type { TicketStubController, TicketStubState } from "@rivetjs/cdk/ticket-stub";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { ticketStubVariants } from "../../../styles/src/components/ticket-stub/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";

const SLOTS = ticketStubVariants();

/** Props of the parts that are drawn as a `div`. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};
/** Props of the parts that are drawn as a `span`. */
type SpanProps = Omit<JSX.IntrinsicElements["span"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The words of the ticket, to write them in another language. */
interface TicketStubLabels {
  /** Text of the stamp, also said to screen readers when it lands. @default "Used" */
  used: string;
  /** Said to screen readers while `onTear` is on its way. @default "Checking the ticket" */
  waiting: string;
  /**
   * Shown under the ticket and said when `onTear` failed. A function gets what it was rejected with.
   * @default "That did not go through. Tear it again."
   */
  failed: string | ((error: unknown) => string);
}

const LABELS: TicketStubLabels = {
  used: "Used",
  waiting: "Checking the ticket",
  failed: "That did not go through. Tear it again.",
};

/** Where the ticket is and what can be done with it. `useTicketStub()` returns it. */
interface TicketStubControls {
  /** Whether the ticket is whole, waits for `onTear`, is used or failed. */
  state: () => TicketStubState;
  /** Tears it as a key does. `isConfirmed`: it was used somewhere else, so `onTear` is not called. */
  tear: (options?: {
    /** It was used somewhere else, so there is nothing left to ask. */
    isConfirmed?: boolean;
  }) => void;
  /** Gives a new ticket with its stub on, and tells `onTornChange`. */
  reset: () => void;
}

/** What the ticket shares with the parts inside. */
interface TicketStubContextValue {
  /** Where the ticket is and what can be done with it, also for the app. */
  controls: TicketStubControls;
  /** The code behind the finger, made when it is first needed. `undefined` while a part is missing. */
  attach: () => TicketStubController | undefined;
  /** The text of the stamp, unless it has children of its own. */
  stamp: () => string;
  /** Whether people are kept from tearing the stub off. */
  isDisabled: () => boolean | undefined;
}
/** Connects the ticket with the parts inside. */
const TicketStubContext = createContext<TicketStubContextValue | null>(null);
/** What the ticket shares, for one of its parts. Outside of a ticket it throws and names the part. */
const useTicket = (part: string): TicketStubContextValue => {
  const context = useContext(TicketStubContext);
  if (!context) throw new Error(`${part} outside TicketStub`);
  return context;
};
/** Where the ticket is and what can be done with it, for a component of yours inside. */
const useTicketStub = (): TicketStubControls => useTicket("useTicketStub").controls;

/** Props of the ticket, which knows if it has been used. */
interface TicketStubRootProps extends DivProps {
  /** `TicketStub.Main`, the part that stays, and `TicketStub.Stub`, the part that comes off. */
  children?: Content;
  /**
   * It has been used. A value, an accessor or a two-way Signal. Set it to `true` from outside and the ticket tears by itself, without
   * `onTear`; set it to `false` for a new ticket.
   */
  isTorn?: boolean | Signal<boolean> | (() => boolean);
  /** `true` when the stamp lands, `false` after `reset()` of `useTicketStub`. */
  onTornChange?: (isTorn: boolean) => void;
  /**
   * The stub is off. Return a promise and the stamp lands when it is done; until then the ticket waits. When the promise is rejected
   * the stub comes back and `labels.failed` is shown.
   */
  onTear?: () => unknown;
  /** `waiting`: the stub is off, `onTear` is on its way. `failed`: it was rejected, with `error`, and the stub is back. */
  onStateChange?: (state: TicketStubState, error?: unknown) => void;
  /** Nobody can tear the stub off. `isTorn` still can. */
  isDisabled?: boolean;
  /** Turns off the ticks that a phone gives the hand at every hole. */
  isSilent?: boolean;
  /** Words of yours, for another language. The ones you leave out stay English. */
  labels?: Partial<TicketStubLabels>;
}

/** A ticket whose stub is torn off by hand, once. Then the stamp lands on what stays. */
const TicketStubRoot = (props: TicketStubRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "isDisabled",
    "isSilent",
    "isTorn",
    "labels",
    "onStateChange",
    "onTear",
    "onTornChange",
    "ref",
  ]);
  const root = createRef<HTMLDivElement>();
  const own = signal(false);
  /** Whether it has been used, from the app or from what we know ourselves. */
  const isTorn = (): boolean => {
    const given = local.isTorn;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  /** A text of the app, or ours when it gave none. */
  const words = <K extends keyof TicketStubLabels>(key: K): TicketStubLabels[K] =>
    local.labels?.[key] ?? LABELS[key];
  /** Whether people are kept from tearing the stub off, read at each use. */
  const isDisabled = (): boolean | undefined => local.isDisabled;
  const wasTorn = untrack(isTorn);
  const state = signal<TicketStubState>(wasTorn ? "used" : "whole");
  /** Keeps whether it is used, and tells the app when that is news. */
  const change = (next: boolean): void => {
    if (untrack(isTorn) === next) return;
    const given = untrack(() => local.isTorn);
    if (given === undefined) own.set(next);
    else if (typeof given === "function" && "set" in given) given.set(next);
    local.onTornChange?.(next);
  };

  let ticket: TicketStubController | undefined;
  /** The stub the controller holds. An app may take it away and draw it again. */
  let held: Element | null = null;
  /** The code behind the finger for the stub that is there now, made when it is first needed. */
  const attach = (): TicketStubController | undefined =>
    untrack(() => {
      const element = root();
      const stub = element && ownPart(element, "[data-ticket-stub]", "[data-ticket-part]");
      if (stub !== held) {
        ticket?.destroy();
        ticket = undefined;
        held = stub ?? null;
      }
      if (!element || !stub || !ownPart(element, "[data-ticket-stub]", "[data-ticket-main]"))
        return undefined;
      return (ticket ??= attachTicketStub(element, {
        /** Read at each use, so that a later change counts. */
        get isDisabled() {
          return untrack(isDisabled);
        },
        /** Read at each use, so that a later change counts. */
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        /** Read at each use, so that a later language counts. */
        get usedMessage() {
          return untrack(() => words("used"));
        },
        /** Read at each use, so that a later language counts. */
        get waitingMessage() {
          return untrack(() => words("waiting"));
        },
        /** Read at each use, so that a later language counts. */
        get errorMessage() {
          return untrack(() => words("failed"));
        },
        /** Asks the app, which may answer with a promise. */
        onTear: () => local.onTear?.(),
        /** Keeps the new state and tells the app. The stamp has landed when it is `used`. */
        onStateChange(next, error) {
          state.set(next);
          local.onStateChange?.(next, error);
          if (next === "used") change(true);
        },
      }));
    });
  /** Brings the ticket to what the app says: torn without asking `onTear`, or whole again. */
  const follow = (next: boolean): void => {
    const controller = attach();
    if (next) controller?.tear({ isConfirmed: true });
    else controller?.reset();
    if (controller) return;
    // Nothing to tear: it is simply there.
    state.set(next ? "used" : "whole");
    root()?.setAttribute("data-state", next ? "used" : "whole");
    root()?.toggleAttribute("data-torn", next);
  };
  let last = wasTorn;
  clientEffect(
    () => {
      const next = isTorn();
      if (next === last) return;
      last = next;
      follow(next);
    },
    { when: "interaction" },
  );
  onCleanup(() => ticket?.destroy());

  const context: TicketStubContextValue = {
    controls: {
      state,
      /** Tears the stub off, as a key does. */
      tear: (how) => attach()?.tear(how),
      /** Puts the stub back on and forgets that the ticket was used. */
      reset() {
        last = false;
        follow(false);
        change(false);
      },
    },
    attach,
    stamp: () => words("used"),
    isDisabled,
  };
  return (
    <div
      data-slot="ticket-stub"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-state={wasTorn ? "used" : "whole"}
      data-ticket-stub=""
      data-torn={wasTorn ? "" : undefined}
    >
      <Provider token={TicketStubContext} value={context}>
        {local.children}
      </Provider>
      <div role="status" class={SLOTS.status()} data-slot="ticket-stub-status" data-ticket-status="" />
    </div>
  );
};

/** Props of the part of the ticket that stays. */
interface TicketStubMainProps extends DivProps {
  /**
   * What stays: a picture, what it is for, where and when. The stamp lands in its lower corner, at the end of the line. A `Stamp` or a
   * `Spinner` in here takes the place of ours.
   */
  children?: Content;
}

/** The part of the ticket that stays, with a place for the stamp in its lower corner. */
const TicketStubMain = (props: TicketStubMainProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  useTicket("TicketStub.Main");
  return (
    <div
      tabIndex={-1}
      data-slot="ticket-stub-main"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.main, local.class)}
      data-ticket-main=""
    >
      {local.children}
      <TicketStubSpinner data-default="" />
      <TicketStubStamp data-default="" />
    </div>
  );
};

/** Props of what is there while `onTear` is on its way. */
interface TicketStubSpinnerProps extends SpanProps {
  /** Something of yours that shows the waiting. @default a Spinner */
  children?: Content;
}

/** Stands where the stamp will be, when the answer takes longer than a moment. */
const TicketStubSpinner = (props: TicketStubSpinnerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  useTicket("TicketStub.Spinner");
  if (local.children === undefined)
    return (
      <SpinnerRoot
        role="presentation"
        aria-label={undefined}
        data-slot="ticket-stub-spinner"
        {...rest}
        ref={local.ref}
        class={composeSlotClassName(SLOTS.spinner, local.class)}
      />
    );
  return (
    <span
      aria-hidden="true"
      data-slot="ticket-stub-spinner"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.spinner, local.class)}
    >
      {local.children}
    </span>
  );
};

/** Props of the stamp that lands on a used ticket. */
interface TicketStubStampProps extends SpanProps {
  /** A text or a picture of yours on the stamp. @default `labels.used` */
  children?: Content;
}

/** Lands when the ticket is used. A screen reader hears `labels.used` instead. */
const TicketStubStamp = (props: TicketStubStampProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { stamp } = useTicket("TicketStub.Stamp");
  return (
    <span
      aria-hidden="true"
      data-slot="ticket-stub-stamp"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.stamp, local.class)}
      data-ticket-stamp=""
    >
      {local.children ?? stamp()}
    </span>
  );
};

/** Props of the part that is torn off. */
interface TicketStubStubProps extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "type"> {
  /** What comes off with it: one or two short lines, a code. Only text and pictures, as it is one button. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The part that is torn off, by a finger or with Enter. It is one button. */
const TicketStubStub = (props: TicketStubStubProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "disabled",
    "onClick",
    "onPointerDown",
    "ref",
  ]);
  const { attach, controls, isDisabled } = useTicket("TicketStub.Stub");
  return (
    <button
      type="button"
      data-slot="ticket-stub-stub"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.stub, local.class)}
      data-ticket-part=""
      disabled={isDisabled() || local.disabled}
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) attach()?.press(event);
      }}
      onClick={(event) => {
        // A keyboard and a screen reader click without a place.
        if (appFirst(local.onClick, event) && event.detail === 0) controls.tear();
      }}
    >
      {local.children}
    </button>
  );
};

export { TicketStubMain, TicketStubRoot, TicketStubSpinner, TicketStubStamp, TicketStubStub, useTicketStub };
export type {
  TicketStubControls,
  TicketStubLabels,
  TicketStubMainProps,
  TicketStubRootProps,
  TicketStubSpinnerProps,
  TicketStubStampProps,
  TicketStubStubProps,
};
