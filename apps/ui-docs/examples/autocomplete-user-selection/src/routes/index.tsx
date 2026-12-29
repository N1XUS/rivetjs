// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/autocomplete/user-selection.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createFilter } from "@rivetjs/cdk/i18n/filter";
import { signal } from "@rivetjs/reactivity";
import { Autocomplete } from "@rivetjs/ui/autocomplete";
import { Avatar } from "@rivetjs/ui/avatar";
import { Description } from "@rivetjs/ui/description";
import { EmptyState } from "@rivetjs/ui/empty-state";
import { selectedKeys as keysOf, type Key } from "@rivetjs/cdk/select";
import { Label } from "@rivetjs/ui/label";
import { ListBox } from "@rivetjs/ui/list-box";
import { SearchField } from "@rivetjs/ui/search-field";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import omarPhoto from "../assets/avatar-person-3.jpg?image";
import nadiaPhoto from "../assets/avatar-person-4.jpg?image";
import larsPhoto from "../assets/avatar-person-16.jpg?image";

export const head = { title: "Autocomplete: User Selection" };

// #region demo
const { contains } = createFilter({ sensitivity: "base" });

export function UserSelection() {
  const users = [
    {
      avatarUrl: larsPhoto.src,
      email: "bob@example.com",
      id: "1",
      name: "Bob",
    },
    {
      email: "fred@example.com",
      id: "2",
      name: "Fred",
    },
    {
      avatarUrl: marthaPhoto.src,
      email: "martha@example.com",
      id: "3",
      name: "Martha",
    },
    {
      avatarUrl: omarPhoto.src,
      email: "omar@example.com",
      id: "4",
      name: "Omar",
    },
    {
      avatarUrl: nadiaPhoto.src,
      email: "nadia@example.com",
      id: "5",
      name: "Nadia",
    },
  ];

  const selectedKey = signal<Key | null>(null);

  return (
    <Autocomplete class="w-[256px]" placeholder="Select a user" selectionMode="single" value={selectedKey}>
      <Label>User</Label>
      <Autocomplete.Trigger>
        <Autocomplete.Value>
          {({ defaultChildren, isPlaceholder, state }) => {
            if (isPlaceholder() || keysOf(state).length === 0) {
              return defaultChildren;
            }

            const selectedItems = keysOf(state);

            if (selectedItems.length > 1) {
              return `${selectedItems.length} users selected`;
            }

            const selectedItem = users.find((user) => user.id === selectedItems[0]);

            if (!selectedItem) {
              return defaultChildren;
            }

            return (
              <div class="flex items-center gap-2">
                <Avatar class="size-4" size="sm">
                  <Avatar.Image src={selectedItem.avatarUrl} />
                  <Avatar.Fallback name={selectedItem.name} />
                </Avatar>
                <span>{selectedItem.name}</span>
              </div>
            );
          }}
        </Autocomplete.Value>
        <Autocomplete.ClearButton />
        <Autocomplete.Indicator />
      </Autocomplete.Trigger>
      <Autocomplete.Popover>
        <Autocomplete.Filter filter={(text, input) => contains(text, input)}>
          <SearchField autoFocus aria-label="Search users" name="search" variant="secondary">
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Search" />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
          <ListBox renderEmptyState={() => <EmptyState>No results found</EmptyState>}>
            {users.map((user) => (
              <ListBox.Item id={user.id} textValue={user.name}>
                <Avatar size="sm">
                  <Avatar.Image src={user.avatarUrl} />
                  <Avatar.Fallback name={user.name} />
                </Avatar>
                <div class="flex flex-col">
                  <Label>{user.name}</Label>
                  <Description>{user.email}</Description>
                </div>
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Autocomplete.Filter>
      </Autocomplete.Popover>
    </Autocomplete>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <UserSelection />
    </div>
  );
}
