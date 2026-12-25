// TicketStub: a ticket whose lower part is torn off by hand; the part that stays is stamped.
// Spec: docs/design/specs/2026-12-24-small-components-design.md.
// - Behaviour is `attachTicketStub` of `@rivetjs/cdk/ticket-stub`; this file is markup, labels and who knows that it is torn.
// - The server renders either the whole ticket or the torn one. Nothing runs before the first press.
import { attachTicketStub } from "@rivetjs/cdk/ticket-stub";
import type { TicketStubController } from "@rivetjs/cdk/ticket-stub";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { ticketStubVariants } from "../../../styles/src/components/ticket-stub/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";

const SLOTS = ticketStubVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> & { class?: string; children?: Content };

interface TicketStubContextValue {
  ticket?: () => TicketStubController | undefined;
  stampLabel?: () => string;
  isDisabled?: () => boolean | undefined;
}
const TicketStubContext = createContext<TicketStubContextValue>({});

/* -------------------------------------------------------------------------------------------------
 * TicketStub Root
 * -----------------------------------------------------------------------------------------------*/
interface TicketStubRootProps extends DivProps {
  /** `TicketStub.Main` and `TicketStub.Stub`. */
  children?: Content;
  /**
   * It has been used. A value, an accessor or a two-way Signal. Set it to `true` from outside and the ticket tears by itself, without
   * `onTear`; set it to `false` for a new ticket.
   */
  isTorn?: boolean | Signal<boolean> | (() => boolean);
  /** `true` when the stamp lands. */
  onTornChange?: (isTorn: boolean) => void;
  /**
   * The stub is off. Return a promise and the stamp lands when it is done; until then the ticket waits. When the promise is rejected
   * the stub comes back and `errorLabel` is shown.
   */
  onTear?: () => unknown;
  /** The stub stays on. */
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** Text of the stamp, also said when it lands. @default "Used" */
  stampLabel?: string;
  /** Said while `onTear` is on its way. @default "Checking the ticket" */
  waitingLabel?: string;
  /** Shown under the ticket and said when `onTear` failed. @default "That did not go through. Tear it again." */
  errorLabel?: string;
}

const TicketStubRoot = (props: TicketStubRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "errorLabel",
    "isDisabled",
    "isSilent",
    "isTorn",
    "onTear",
    "onTornChange",
    "stampLabel",
    "waitingLabel",
  ]);
  const root = createRef<HTMLDivElement>();
  const own = signal(false);
  const isTorn = (): boolean => {
    const given = local.isTorn;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  const stampLabel = (): string => local.stampLabel ?? "Used";
  const isDisabled = (): boolean | undefined => local.isDisabled;
  const wasTorn = untrack(isTorn);
  const change = (next: boolean): void => {
    if (untrack(isTorn) === next) return;
    const given = untrack(() => local.isTorn);
    if (given === undefined) own.set(next);
    else if (typeof given === "function" && "set" in given) given.set(next);
    local.onTornChange?.(next);
  };

  let ticket: TicketStubController | undefined;
  const attach = (): TicketStubController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (ticket ??= attachTicketStub(element, {
        get isDisabled() {
          return untrack(isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        get usedMessage() {
          return untrack(stampLabel);
        },
        get waitingMessage() {
          return untrack(() => local.waitingLabel ?? "Checking the ticket");
        },
        get errorMessage() {
          return untrack(() => local.errorLabel ?? "That did not go through. Tear it again.");
        },
        onTear: () => local.onTear?.(),
        onStateChange(state) {
          if (state === "used") change(true);
        },
      }));
    });
  let last = wasTorn;
  clientEffect(
    () => {
      const next = isTorn();
      if (next === last) return;
      last = next;
      if (next) attach()?.tear({ isConfirmed: true });
      else attach()?.reset();
    },
    { when: "interaction" },
  );
  onCleanup(() => ticket?.destroy());

  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="ticket-stub"
      data-state={wasTorn ? "used" : "whole"}
      data-ticket-stub=""
      data-torn={wasTorn ? "" : undefined}
    >
      <Provider token={TicketStubContext} value={{ ticket: attach, stampLabel, isDisabled }}>
        {local.children}
      </Provider>
      <div role="status" class={SLOTS.status()} data-slot="ticket-stub-status" data-ticket-status="" />
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * TicketStub Main
 * -----------------------------------------------------------------------------------------------*/
interface TicketStubMainProps extends DivProps {
  /** What stays: a picture, what it is for, where and when. The stamp lands in its lower corner, at the end of the line. */
  children?: Content;
}

const TicketStubMain = (props: TicketStubMainProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(TicketStubContext);
  return (
    <div tabIndex={-1} {...rest} class={composeSlotClassName(SLOTS.main, local.class)} data-slot="ticket-stub-main" data-ticket-main="">
      {local.children}
      <SpinnerRoot role="presentation" aria-label={undefined} class={SLOTS.spinner()} data-slot="ticket-stub-spinner" />
      <span aria-hidden="true" class={SLOTS.stamp()} data-slot="ticket-stub-stamp" data-ticket-stamp="">
        {context.stampLabel?.()}
      </span>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * TicketStub Stub
 * -----------------------------------------------------------------------------------------------*/
interface TicketStubStubProps extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "ref" | "type" | "disabled"> {
  /** What comes off: one or two short lines, a code. */
  children?: Content;
  class?: string;
}

const TicketStubStub = (props: TicketStubStubProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "onPointerDown"]);
  const context = useContext(TicketStubContext);
  return (
    <button
      type="button"
      {...rest}
      class={composeSlotClassName(SLOTS.stub, local.class)}
      data-slot="ticket-stub-stub"
      data-ticket-part=""
      disabled={context.isDisabled?.()}
      onPointerDown={(event) => {
        local.onPointerDown?.(event);
        context.ticket?.()?.press(event);
      }}
      onClick={(event) => {
        local.onClick?.(event);
        // A keyboard and a screen reader click without a place.
        if (event.detail === 0) context.ticket?.()?.tear();
      }}
    >
      {local.children}
    </button>
  );
};

export { TicketStubMain, TicketStubRoot, TicketStubStub };
export type { TicketStubMainProps, TicketStubRootProps, TicketStubStubProps };
