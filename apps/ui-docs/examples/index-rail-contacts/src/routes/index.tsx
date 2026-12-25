import { Icon } from "@rivetjs/kit/icon";
import { computed, signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { Avatar } from "@rivetjs/ui/avatar";
import { IndexRail } from "@rivetjs/ui/index-rail";
import { SearchField } from "@rivetjs/ui/search-field";
import { SwipeActions } from "@rivetjs/ui/swipe-actions";
import { Star, Trash2 } from "lucide";

export const head = { title: "IndexRail: Contacts" };

// #region demo
interface Contact {
  name: string;
  role: string;
  isStarred?: boolean;
}

const CONTACTS: Contact[] = (
  "Ada Holm:Printer,Amir Said:Sound,Anna Vik:Stage,Bea Lund:Light,Boris Hale:Driver,Carl Moen:Kitchen,Cleo Park:Tickets,Dana Fox:Press," +
  "Emil Aas:Stage,Eva Stone:Costume,Finn Dahl:Sound,Grace Oda:Front desk,Hugo Lie:Light,Ida Berg:Kitchen,Ines Ruiz:Set,Jonas Ek:Driver," +
  "Kira Volk:Press,Lars Bye:Set,Lena Roth:Costume,Maya Lind:Tickets,Milo Hart:Sound,Nora Berg:Stage,Oskar Ness:Light,Petra Hall:Set," +
  "Rosa Diaz:Kitchen,Sami Koski:Front desk,Selma Dahl:Costume,Tara Quinn:Press,Uma Shah:Tickets,Vera Holt:Set,Wes Clark:Driver,Zoe Lane:Sound"
)
  .split(",")
  .map((entry) => ({ name: entry.split(":")[0]!, role: entry.split(":")[1]! }));

const initials = (name: string) => name.replace(/[^A-Z]/g, "");

export function Contacts() {
  const contacts = signal(CONTACTS);
  const query = signal("");

  const sections = computed(() => {
    const words = query().trim().toLowerCase();
    const found = contacts().filter((contact) => contact.name.toLowerCase().includes(words));
    return [...new Set(found.map((contact) => contact.name[0]!))].map((letter) => ({
      letter,
      contacts: found.filter((contact) => contact.name[0] === letter),
    }));
  });
  const star = (name: string) => contacts.set(contacts().map((c) => (c.name === name ? { ...c, isStarred: !c.isStarred } : c)));
  const remove = (name: string) => contacts.set(contacts().filter((c) => c.name !== name));

  return (
    <div class="flex h-dvh w-full max-w-md flex-col">
      <div class="p-4 pb-2">
        <SearchField id="contacts-search" aria-label="Search contacts" value={query} fullWidth>
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Search" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
      </div>
      <div class="relative min-h-0 flex-1">
        <div id="contacts" class="h-full overflow-y-auto pe-9" tabIndex={0} role="region" aria-label="Contacts">
          <Show when={sections().length === 0}>
            <p class="p-4 text-sm text-muted">Nobody has that name.</p>
          </Show>
          <For each={sections()} by={(section) => section.letter}>
            {(section) => (
              <section data-index-section={section().letter} aria-label={section().letter} class="outline-none">
                <h2 class="sticky top-0 z-1 bg-background px-4 py-1 text-xs font-medium text-muted">{section().letter}</h2>
                <ul>
                  <For each={section().contacts} by={(contact) => contact.name}>
                    {(contact) => (
                      <li>
                        <SwipeActions>
                          <SwipeActions.End>
                            <SwipeActions.Action
                              color="warning"
                              icon={<Icon icon={Star} />}
                              aria-label={`Star ${contact().name}`}
                              onAction={() => star(contact().name)}
                            >
                              Star
                            </SwipeActions.Action>
                            <SwipeActions.Action
                              color="danger"
                              icon={<Icon icon={Trash2} />}
                              aria-label={`Delete ${contact().name}`}
                              onAction={() => remove(contact().name)}
                            >
                              Delete
                            </SwipeActions.Action>
                          </SwipeActions.End>
                          <SwipeActions.Content class="flex items-center gap-3 bg-background px-4 py-2">
                            <Avatar size="sm">
                              <Avatar.Fallback>{initials(contact().name)}</Avatar.Fallback>
                            </Avatar>
                            <div class="min-w-0 flex-1">
                              <p class="truncate text-sm font-medium">{contact().name}</p>
                              <p class="truncate text-xs text-muted">{contact().role}</p>
                            </div>
                            <Show when={contact().isStarred}>
                              <Icon icon={Star} size={16} class="fill-current text-warning" aria-label="Starred" />
                            </Show>
                          </SwipeActions.Content>
                        </SwipeActions>
                      </li>
                    )}
                  </For>
                </ul>
              </section>
            )}
          </For>
        </div>
        <IndexRail target="contacts" aria-label="First letters" sections={sections().map((section) => section.letter)} />
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex justify-center">
      <Contacts />
    </div>
  );
}
