import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { ActionBar } from "@rivetjs/ui/action-bar";
import { Button } from "@rivetjs/ui/button";
import { SelectGrid } from "@rivetjs/ui/select-grid";
import { Send, X } from "lucide";
import { PHOTOS } from "./data.ts";
import type { Photo } from "./data.ts";

export function Photos(props: { onSend: (photos: Photo[]) => void }) {
  const selected = signal<ReadonlySet<string>>(new Set());
  const clear = () => selected.set(new Set());
  const send = () => {
    props.onSend(PHOTOS.filter((photo) => selected().has(photo.id)));
    clear();
  };

  return (
    <div class="photos h-full overflow-y-auto px-2 pt-13 pb-24">
      <header class="flex items-baseline justify-between px-2 py-4">
        <h1 class="text-lg font-semibold">Last year</h1>
        <span class="text-sm text-muted">Hold one, then draw over more</span>
      </header>
      <SelectGrid aria-label="Photos" selectedKeys={selected}>
        <For each={PHOTOS} by={(photo) => photo.id}>
          {(photo) => (
            <SelectGrid.Item id={photo().id}>
              <img src={photo().src} alt={photo().name} />
            </SelectGrid.Item>
          )}
        </For>
      </SelectGrid>
      <ActionBar isOpen={selected().size > 0} aria-label="Chosen photos">
        <ActionBar.Prefix>
          <span id="chosen" class="px-2 text-sm font-medium whitespace-nowrap tabular-nums">
            {selected().size} chosen
          </span>
        </ActionBar.Prefix>
        <ActionBar.Content>
          <Button id="send-photos" size="sm" onPress={send}>
            <Icon icon={Send} />
            Send to the chat
          </Button>
        </ActionBar.Content>
        <ActionBar.Suffix>
          <Button size="sm" variant="ghost" isIconOnly aria-label="Choose none" onPress={clear}>
            <Icon icon={X} />
          </Button>
        </ActionBar.Suffix>
      </ActionBar>
    </div>
  );
}
