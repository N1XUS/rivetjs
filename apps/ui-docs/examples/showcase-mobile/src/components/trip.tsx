import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { LayeredCard } from "@rivetjs/ui/layered-card";
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";
import { SwipeActions } from "@rivetjs/ui/swipe-actions";
import { Toast, ToastQueue } from "@rivetjs/ui/toast";
import { Check, Trash2, Undo2 } from "lucide";
import { dune, LATE_STOP, STOPS } from "./data.ts";
import type { Stop } from "./data.ts";

const queue = new ToastQueue({ name: "trip", maxVisibleToasts: 1 });
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export function Trip(props: { onPaid: () => void }) {
  const stops = signal(STOPS);

  const toggle = (id: string) => stops.set(stops().map((stop) => (stop.id === id ? { ...stop, isDone: !stop.isDone } : stop)));
  const remove = (gone: Stop) => {
    const before = stops();
    stops.set(before.filter((stop) => stop.id !== gone.id));
    const key = queue.add({
      title: "Taken off the plan",
      description: gone.what,
      actionProps: {
        children: "Undo",
        onPress: () => {
          stops.set(before);
          queue.close(key);
        },
      },
    });
  };
  const load = async () => {
    await wait(900);
    if (!stops().some((stop) => stop.id === LATE_STOP.id)) stops.set([...stops(), LATE_STOP]);
  };

  return (
    <>
      <Toast.Provider placement="bottom" queue={queue} />
      <LayeredCard
        class="h-full"
        peek="56cqh"
        onRefresh={load}
        bar={
          <>
            <span>The island</span>
            <span class="text-muted">12 June</span>
          </>
        }
      >
        <LayeredCard.Back class="bg-[#c9a27c]">
          <img src={dune.src} alt="Dunes in the evening" class="trip-photo size-full object-cover" />
          <div class="trip-words absolute inset-x-6 top-16 text-black">
            <h1 class="text-3xl font-semibold tracking-tight">The island</h1>
            <p class="text-sm font-medium">12 to 14 June, five of us</p>
          </div>
        </LayeredCard.Back>
        <LayeredCard.Card>
          <LayeredCard.Title>Friday</LayeredCard.Title>
          <ul id="stops" class="mx-3 overflow-clip rounded-2xl">
            <For each={stops()} by={(stop) => stop.id}>
              {(stop) => (
                <li id={`stop-${stop().id}`} class="border-b border-separator last:border-0">
                  <SwipeActions>
                    <SwipeActions.Start>
                      <SwipeActions.Action
                        color="success"
                        icon={<Icon icon={stop().isDone ? Undo2 : Check} />}
                        aria-label={stop().isDone ? `${stop().what}: not done` : `${stop().what}: done`}
                        onAction={() => toggle(stop().id)}
                      >
                        {stop().isDone ? "Not done" : "Done"}
                      </SwipeActions.Action>
                    </SwipeActions.Start>
                    <SwipeActions.End>
                      <SwipeActions.Action
                        color="danger"
                        icon={<Icon icon={Trash2} />}
                        aria-label={`Take off: ${stop().what}`}
                        isDismissing
                        onAction={() => remove(stop())}
                      >
                        Take off
                      </SwipeActions.Action>
                    </SwipeActions.End>
                    <SwipeActions.Content class="flex items-center gap-4 px-3 py-3 text-sm">
                      <time class="w-10 text-muted tabular-nums">{stop().time}</time>
                      <div class="min-w-0 flex-1">
                        <p class={stop().isDone ? "truncate font-medium text-muted line-through" : "truncate font-medium"}>{stop().what}</p>
                        <p class="truncate text-muted">{stop().where}</p>
                      </div>
                    </SwipeActions.Content>
                  </SwipeActions>
                </li>
              )}
            </For>
          </ul>
          <section class="flex flex-col gap-4 p-6">
            <p class="flex items-baseline justify-between gap-4">
              <span class="text-sm text-muted">Your share of the house</span>
              <span class="text-2xl font-semibold tracking-tight tabular-nums">€86.00</span>
            </p>
            <SlideToConfirm
              label="Slide to pay €86.00"
              actionLabel="Pay €86.00"
              doneLabel="Paid"
              onConfirm={() => wait(700)}
              onStateChange={(state) => {
                if (state === "done") props.onPaid();
              }}
            />
          </section>
        </LayeredCard.Card>
      </LayeredCard>
    </>
  );
}
