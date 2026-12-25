import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { CollapsibleHeader } from "@rivetjs/ui/collapsible-header";
import { SwipeActions } from "@rivetjs/ui/swipe-actions";
import { ChevronLeft, Heart, ListPlus } from "lucide";
import person from "../assets/avatar-person-4.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "CollapsibleHeader: Cover" };

// #region demo
const RECORDINGS = [
  ["Low tide at the pier", "Skagen", "12:40"],
  ["Rain on a tin roof", "Møn", "31:05"],
  ["Night ferry, lower deck", "Rønne", "48:12"],
  ["Beech forest, no wind", "Silkeborg", "22:30"],
  ["Harbour before six", "Esbjerg", "17:54"],
  ["Cranes over the marsh", "Ribe", "09:21"],
  ["The long beach", "Blåvand", "40:00"],
  ["Church bells, far away", "Ærø", "06:18"],
  ["Ice on the lake", "Viborg", "14:47"],
  ["Grandfather's clock", "At home", "60:00"],
  ["Tram depot", "Aarhus", "25:33"],
  ["Dunes at dusk", "Råbjerg", "19:02"],
];

export function Album() {
  const isLiked = signal(false);
  const queued = signal<string[]>([]);
  return (
    <div class="mx-auto w-full max-w-md">
      <CollapsibleHeader variant="cover">
        <CollapsibleHeader.Cover>
          <img src={tide.src} alt="" />
        </CollapsibleHeader.Cover>
        <CollapsibleHeader.Avatar>
          <img src={person.src} alt="" />
        </CollapsibleHeader.Avatar>
        <CollapsibleHeader.Title>Quiet places</CollapsibleHeader.Title>
        <CollapsibleHeader.Subtitle>Recorded by Ama Lindgaard</CollapsibleHeader.Subtitle>
        <CollapsibleHeader.Actions side="start">
          <Button isIconOnly variant="ghost" class="size-11 bg-black/40 text-white" aria-label="Back">
            <Icon icon={ChevronLeft} class="rtl:-scale-x-100" />
          </Button>
        </CollapsibleHeader.Actions>
        <CollapsibleHeader.Actions side="end">
          <Button
            isIconOnly
            variant="ghost"
            class="size-11 bg-black/40 text-white"
            aria-label="Like"
            aria-pressed={isLiked()}
            onPress={() => isLiked.set(!isLiked())}
          >
            <Icon icon={Heart} class={isLiked() ? "fill-current" : ""} />
          </Button>
        </CollapsibleHeader.Actions>
      </CollapsibleHeader>
      <p role="status" class="px-4 py-3 text-sm text-muted">
        {queued().length === 0 ? "12 recordings. Swipe one to queue it." : `${queued().length} in the queue, next: ${queued()[0]}`}
      </p>
      <ol>
        <For each={RECORDINGS} by={([name]) => name!}>
          {(recording) => (
            <li>
              <SwipeActions>
                <SwipeActions.End>
                  <SwipeActions.Action
                    color="accent"
                    icon={<Icon icon={ListPlus} />}
                    aria-label={`Queue ${recording()[0]}`}
                    onAction={() => queued.set([...queued(), recording()[0]!])}
                  >
                    Queue
                  </SwipeActions.Action>
                </SwipeActions.End>
                <SwipeActions.Content class="flex items-center gap-3 border-b border-separator bg-background px-4 py-3 text-sm">
                  <div class="min-w-0 flex-1">
                    <p class="truncate font-medium">{recording()[0]}</p>
                    <p class="truncate text-muted">{recording()[1]}</p>
                  </div>
                  <span class="text-muted tabular-nums">{recording()[2]}</span>
                </SwipeActions.Content>
              </SwipeActions>
            </li>
          )}
        </For>
      </ol>
    </div>
  );
}
// #endregion

export default function Demo() {
  return <Album />;
}
