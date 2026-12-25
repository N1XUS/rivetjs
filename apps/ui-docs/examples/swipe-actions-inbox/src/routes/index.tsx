import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { Avatar } from "@rivetjs/ui/avatar";
import { SwipeActions } from "@rivetjs/ui/swipe-actions";
import { Toast, ToastQueue } from "@rivetjs/ui/toast";
import { Archive, MailOpen, Trash2 } from "lucide";

export const head = { title: "SwipeActions: Inbox with undo" };

// #region demo
interface Mail {
  id: string;
  from: string;
  initials: string;
  subject: string;
  time: string;
  isUnread: boolean;
}

const MAILS: Mail[] = [
  { id: "nora", from: "Nora Berg", initials: "NB", subject: "Photos from the workshop", time: "09:41", isUnread: true },
  { id: "tom", from: "Tom Hale", initials: "TH", subject: "Can we move Thursday to ten?", time: "08:15", isUnread: true },
  { id: "print", from: "Print shop", initials: "PS", subject: "Your posters are ready", time: "Tue", isUnread: false },
  { id: "ines", from: "Ines Costa", initials: "IC", subject: "Draft of the lease", time: "Mon", isUnread: false },
];

const queue = new ToastQueue({ name: "inbox", maxVisibleToasts: 1 });

export function Inbox() {
  const mails = signal(MAILS);

  // The row has left the screen by the time this runs: take it out of the data, and offer the way back.
  const remove = (mail: Mail, title: string) => {
    const before = mails();
    mails.set(before.filter((m) => m.id !== mail.id));
    const key = queue.add({
      title,
      description: mail.subject,
      actionProps: {
        children: "Undo",
        onPress: () => {
          mails.set(before);
          queue.close(key);
        },
      },
    });
  };
  const toggleRead = (mail: Mail) => mails.set(mails().map((m) => (m.id === mail.id ? { ...m, isUnread: !m.isUnread } : m)));

  return (
    <section class="w-full max-w-sm">
      <Toast.Provider placement="bottom" queue={queue} />
      <header class="flex items-baseline justify-between px-4 pb-2">
        <h2 class="text-lg font-semibold">Inbox</h2>
        <span id="mail-count" class="text-sm text-muted">
          {mails().length} messages
        </span>
      </header>
      <ul class="overflow-clip rounded-2xl shadow-surface">
        <For each={mails()} by={(mail) => mail.id}>
          {(mail) => (
            <li id={`mail-${mail().id}`} class="border-b border-separator last:border-0">
              <SwipeActions>
                <SwipeActions.Start>
                  <SwipeActions.Action
                    color="accent"
                    icon={<Icon icon={MailOpen} />}
                    aria-label={`Mark ${mail().from} as ${mail().isUnread ? "read" : "unread"}`}
                    onAction={() => toggleRead(mail())}
                  >
                    {mail().isUnread ? "Read" : "Unread"}
                  </SwipeActions.Action>
                </SwipeActions.Start>
                <SwipeActions.End>
                  <SwipeActions.Action
                    color="danger"
                    icon={<Icon icon={Trash2} />}
                    aria-label={`Delete ${mail().from}`}
                    isDismissing
                    onAction={() => remove(mail(), "Deleted")}
                  >
                    Delete
                  </SwipeActions.Action>
                  <SwipeActions.Action
                    color="success"
                    icon={<Icon icon={Archive} />}
                    aria-label={`Archive ${mail().from}`}
                    isDismissing
                    onAction={() => remove(mail(), "Archived")}
                  >
                    Archive
                  </SwipeActions.Action>
                </SwipeActions.End>
                <SwipeActions.Content class="flex items-center gap-3">
                  <Avatar size="sm">
                    <Avatar.Fallback>{mail().initials}</Avatar.Fallback>
                  </Avatar>
                  <div class="min-w-0 flex-1">
                    <p class="flex items-center gap-2 text-sm font-medium">
                      <span class="truncate">{mail().from}</span>
                      <Show when={mail().isUnread}>
                        <span data-unread="" class="size-2 shrink-0 rounded-full bg-accent" role="img" aria-label="Unread" />
                      </Show>
                    </p>
                    <p class="truncate text-sm text-muted">{mail().subject}</p>
                  </div>
                  <time class="text-xs text-muted">{mail().time}</time>
                </SwipeActions.Content>
              </SwipeActions>
            </li>
          )}
        </For>
      </ul>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Inbox />
    </div>
  );
}
