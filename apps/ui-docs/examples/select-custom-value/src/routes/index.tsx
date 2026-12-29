// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/select/custom-value.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Avatar } from "@rivetjs/ui/avatar";
import { selectedKeys } from "@rivetjs/cdk/select";
import { Description } from "@rivetjs/ui/description";
import { Label } from "@rivetjs/ui/label";
import { ListBox } from "@rivetjs/ui/list-box";
import { Select } from "@rivetjs/ui/select";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import omarPhoto from "../assets/avatar-person-3.jpg?image";
import nadiaPhoto from "../assets/avatar-person-4.jpg?image";
import larsPhoto from "../assets/avatar-person-16.jpg?image";

export const head = { title: "Select: Custom Value" };

// #region demo
export function CustomValue() {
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

  return (
    <Select class="w-[256px]" placeholder="Select a user">
      <Label>User</Label>
      <Select.Trigger>
        <Select.Value>
          {({ defaultChildren, isPlaceholder, state }) => {
            const keys = selectedKeys(state);

            if (isPlaceholder() || keys.length === 0) {
              return defaultChildren;
            }

            if (keys.length > 1) {
              return `${keys.length} users selected`;
            }

            const selectedItem = users.find((user) => user.id === keys[0]);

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
        </Select.Value>
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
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
      </Select.Popover>
    </Select>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <CustomValue />
    </div>
  );
}
