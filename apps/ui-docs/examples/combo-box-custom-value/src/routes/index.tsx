// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/combo-box/custom-value.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Avatar } from "@rivetjs/ui/avatar";
import { ComboBox } from "@rivetjs/ui/combo-box";
import { Description } from "@rivetjs/ui/description";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { ListBox } from "@rivetjs/ui/list-box";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import omarPhoto from "../assets/avatar-person-3.jpg?image";
import nadiaPhoto from "../assets/avatar-person-4.jpg?image";
import larsPhoto from "../assets/avatar-person-16.jpg?image";

export const head = { title: "ComboBox: Custom Value" };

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
    <ComboBox class="w-[256px]">
      <Label>User</Label>
      <ComboBox.InputGroup>
        <Input placeholder="Search" />
        <ComboBox.Trigger />
      </ComboBox.InputGroup>
      <ComboBox.Popover>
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
      </ComboBox.Popover>
    </ComboBox>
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
