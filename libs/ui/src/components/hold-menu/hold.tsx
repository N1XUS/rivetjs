// What `HoldMenu` and `HoldFan` share: the trigger, the layer that is rendered while it is needed, and the actions. Each passes its
// behaviour (`attachHoldMenu`, `attachHoldFan` of `@rivetjs/cdk/hold-menu`) and its classes.
import type { HoldController, HoldMenuOptions } from "@rivetjs/cdk/hold-menu";
import { createId } from "@rivetjs/cdk/id";
import { Portal } from "@rivetjs/cdk/portal";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

type ButtonProps = Omit<JSX.IntrinsicElements["button"], "class" | "children" | "ref" | "disabled" | "type"> & { class?: string; children?: Content };

interface HoldContextValue {
  id: string;
  trigger: ReturnType<typeof createRef<HTMLButtonElement>>;
  hold: () => HoldController | undefined;
  isOpen: Signal<boolean>;
  /** The layer is on the page: from shortly after the finger landed until everything is back in its place. */
  isRendered: Signal<boolean>;
}

const HoldContext = createContext<HoldContextValue | undefined>(undefined);

interface HoldRootProps {
  /** The trigger and the menu. */
  children?: Content;
  /** Nothing opens. */
  isDisabled?: boolean;
  /** No vibration when it opens and when the finger reaches an action. */
  isSilent?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}

interface HoldProps extends HoldRootProps {
  attach: (trigger: HTMLElement, options: HoldMenuOptions) => HoldController;
}

const Hold = (props: HoldProps): JSX.Element => {
  const trigger = createRef<HTMLButtonElement>();
  const isOpen = signal(false);
  const isRendered = signal(false);
  let controller: HoldController | undefined;
  const hold = (): HoldController | undefined =>
    untrack(() => {
      const element = trigger();
      if (!element) return undefined;
      return (controller ??= props.attach(element, {
        get isDisabled() {
          return untrack(() => props.isDisabled);
        },
        get isSilent() {
          return untrack(() => props.isSilent);
        },
        onRender: (isNeeded) => isRendered.set(isNeeded),
        onOpenChange(next) {
          isOpen.set(next);
          props.onOpenChange?.(next);
        },
      }));
    });
  clientEffect(() => void hold(), { when: "interaction" });
  onCleanup(() => controller?.destroy());
  return (
    <Provider token={HoldContext} value={{ id: createId(), trigger, hold, isOpen, isRendered }}>
      {props.children}
    </Provider>
  );
};

interface HoldTriggerProps extends ButtonProps {
  /**
   * What a short press does, for example open the photo. Without it a short press opens the actions too; with it, keyboards reach
   * them with the context menu key or Shift + F10.
   */
  onClick?: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => void;
}

const HoldTrigger = (props: HoldTriggerProps & { slot: string }): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "id", "onClick", "slot"]);
  const context = useContext(HoldContext)!;
  return (
    <button
      type="button"
      {...rest}
      ref={context.trigger}
      id={local.id ?? context.id}
      data-slot={local.slot}
      data-hold-trigger=""
      data-cm=""
      aria-haspopup="menu"
      aria-expanded={context.isOpen() ? "true" : "false"}
      onPointerDown={(event) => context.hold()?.press(event)}
      onContextMenu={(event) => context.hold()?.menu(event)}
      onKeyDown={(event) => context.hold()?.key(event)}
      onClick={(event) => {
        if (local.onClick) local.onClick(event);
        else context.hold()?.click(event);
      }}
    >
      {local.children}
    </button>
  );
};

interface HoldLayerProps {
  slot: string;
  class?: string;
  backdropClass?: string;
  /** Before the actions: the name and the dot of the fan. */
  before?: Content;
  /** The menu element with the actions. */
  children?: Content;
}

const HoldLayer = (props: HoldLayerProps): JSX.Element => {
  portalTheme();
  const context = useContext(HoldContext)!;
  return (
    <Show when={context.isRendered()}>
      {() => {
        const layer = createRef<HTMLDivElement>();
        onCleanup(() => context.hold()?.place(undefined));
        return (
          <Portal onPlaced={() => context.hold()?.place(layer() ?? undefined)}>
            <div ref={layer} class={props.class} data-slot={props.slot} data-hold-layer="">
              <div class={props.backdropClass} data-hold-backdrop="" />
              {props.before}
              {props.children}
            </div>
          </Portal>
        );
      }}
    </Show>
  );
};

interface HoldItemProps extends Omit<ButtonProps, "onClick"> {
  /** One or two words. */
  children?: Content;
  isDisabled?: boolean;
  /** Called when the finger lets go on the action, and on a press. */
  onAction?: () => void;
}

const HoldItem = (props: HoldItemProps & { slot: string; isDismissing?: boolean }): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "isDisabled", "isDismissing", "onAction", "slot"]);
  const context = useContext(HoldContext)!;
  return (
    <button
      type="button"
      {...rest}
      data-slot={local.slot}
      data-hold-item=""
      role="menuitem"
      tabIndex={-1}
      disabled={local.isDisabled}
      onClick={(event) => context.hold()?.act(event.currentTarget, () => local.onAction?.(), { isDismissing: local.isDismissing })}
    >
      {local.children}
    </button>
  );
};

export { Hold, HoldContext, HoldItem, HoldLayer, HoldTrigger };
export type { HoldItemProps, HoldRootProps, HoldTriggerProps };
