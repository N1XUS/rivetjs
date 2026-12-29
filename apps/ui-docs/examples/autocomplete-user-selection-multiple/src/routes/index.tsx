// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/autocomplete/user-selection-multiple.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createFilter } from "@rivetjs/cdk/i18n/filter";
import { signal } from "@rivetjs/reactivity";
import { Autocomplete } from "@rivetjs/ui/autocomplete";
import { Avatar } from "@rivetjs/ui/avatar";
import { Description } from "@rivetjs/ui/description";
import { EmptyState } from "@rivetjs/ui/empty-state";
import type { Key } from "@rivetjs/cdk/select";
import { Label } from "@rivetjs/ui/label";
import { ListBox } from "@rivetjs/ui/list-box";
import { SearchField } from "@rivetjs/ui/search-field";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import omarPhoto from "../assets/avatar-person-3.jpg?image";
import nadiaPhoto from "../assets/avatar-person-4.jpg?image";
import larsPhoto from "../assets/avatar-person-16.jpg?image";

export const head = { title: "Autocomplete: User Selection Multiple" };

// #region demo
const { contains } = createFilter({ sensitivity: "base" });

export function UserSelectionMultiple() {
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

  const selectedKeys = signal<readonly Key[]>([]);

  return (
    <Autocomplete class="w-[256px]" defaultValue={["1", "2"]} placeholder="Select your teammates" selectionMode="multiple" value={selectedKeys}>
      <Label>Users</Label>
      <Autocomplete.Trigger>
        <Autocomplete.Value>
          <Autocomplete.Tags>
            {(tag) => (
              <Autocomplete.Tag>
                <Avatar class="-ms-1 size-5" size="sm">
                  <Avatar.Image src={users.find((user) => user.id === tag.key)?.avatarUrl} />
                  <Avatar.Fallback name={tag.text()} />
                </Avatar>
                <Autocomplete.TagText />
                <Autocomplete.TagRemove />
              </Autocomplete.Tag>
            )}
          </Autocomplete.Tags>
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
      <UserSelectionMultiple />
    </div>
  );
}
