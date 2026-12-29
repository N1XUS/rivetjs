import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { HoldMenu, useHoldMenu } from "@rivetjs/ui/hold-menu";
import { Download, Share } from "lucide";
import dune from "../assets/cover-dune.jpg?image";
import ember from "../assets/cover-ember.jpg?image";
import pine from "../assets/cover-pine.jpg?image";

export const head = { title: "HoldMenu: Open State" };

// #region demo
const PICTURES = [dune.src, pine.src, ember.src];

/** Anywhere inside of `HoldMenu`. */
function Caption() {
  const menu = useHoldMenu();
  return (
    <p id="caption" class="text-sm text-muted">
      {menu.isOpen() ? "Standing still" : "Changing every two seconds"}
    </p>
  );
}

export function OpenState() {
  const index = signal(0);
  const isPaused = signal(false);
  clientEffect(() => {
    if (isPaused()) return;
    const timer = setInterval(() => index.set((index() + 1) % PICTURES.length), 2000);
    return () => clearInterval(timer);
  });
  return (
    <HoldMenu onOpenChange={(isOpen) => isPaused.set(isOpen)}>
      <div class="grid justify-items-center gap-3">
        <HoldMenu.Trigger id="slides" class="size-40 overflow-hidden rounded-3xl">
          <img src={PICTURES[index()]} alt="Pictures of the week" class="size-full object-cover" />
        </HoldMenu.Trigger>
        <Caption />
      </div>
      <HoldMenu.Menu>
        <HoldMenu.Item icon={<Icon icon={Share} />}>Share this one</HoldMenu.Item>
        <HoldMenu.Item icon={<Icon icon={Download} />}>Keep this one</HoldMenu.Item>
      </HoldMenu.Menu>
    </HoldMenu>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <OpenState />
    </div>
  );
}
