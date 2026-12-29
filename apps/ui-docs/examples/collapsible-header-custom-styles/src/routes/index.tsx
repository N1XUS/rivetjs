import { For } from "@rivetjs/runtime/dom";
import { CollapsibleHeader } from "@rivetjs/ui/collapsible-header";

import dune from "../../../_assets/cover-dune.jpg";
import person from "../../../_assets/avatar-person-5.jpg";

export const head = { title: "CollapsibleHeader: Custom Styles" };

// #region demo
const STOPS = ["Harbour", "Fish market", "Old town", "Library", "Botanic garden", "University", "Stadium", "Mill Street", "Ring road", "Airport"];

export function Route() {
  return (
    <div id="route" class="isolate h-96 w-full max-w-sm overflow-y-auto rounded-2xl shadow-surface" tabIndex={0} role="region" aria-label="Coast road">
      <CollapsibleHeader variant="cover" class="[--collapsible-header-height:240px] [--collapsible-header-tint:rgb(67_20_7/70%)]">
        <CollapsibleHeader.Cover>
          <picture>
            <img src={dune} alt="" />
          </picture>
        </CollapsibleHeader.Cover>
        <CollapsibleHeader.Avatar class="ring-orange-300">
          <img src={person} alt="" />
        </CollapsibleHeader.Avatar>
        <CollapsibleHeader.Title class="font-serif">Coast road</CollapsibleHeader.Title>
        <CollapsibleHeader.Subtitle>Ten stops, with Kenji</CollapsibleHeader.Subtitle>
      </CollapsibleHeader>
      <ul>
        <For each={STOPS} by={(stop) => stop}>
          {(stop) => <li class="border-b border-separator px-4 py-4 text-sm">{stop()}</li>}
        </For>
      </ul>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Route />
    </div>
  );
}
