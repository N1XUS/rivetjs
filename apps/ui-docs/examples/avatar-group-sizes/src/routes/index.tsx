// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/avatar-group/sizes.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Avatar } from "@rivetjs/ui/avatar";
import { AvatarGroup } from "@rivetjs/ui/avatar-group";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import omarPhoto from "../assets/avatar-person-3.jpg?image";
import nadiaPhoto from "../assets/avatar-person-4.jpg?image";
import larsPhoto from "../assets/avatar-person-16.jpg?image";

export const head = { title: "AvatarGroup: Sizes" };

// #region demo
const users = [
  {
    id: 1,
    image: omarPhoto.src,
    name: "Omar Haddad",
  },
  {
    id: 2,
    image: marthaPhoto.src,
    name: "Martha Kelly",
  },
  {
    id: 3,
    name: "Ines Halloran",
  },
  {
    id: 4,
    image: larsPhoto.src,
    name: "Lars Winther",
  },
  {
    id: 5,
    image: nadiaPhoto.src,
    name: "Nadia Cole",
  },
];

export function Sizes() {
  return (
    <div class="flex flex-col items-center gap-6">
      <div class="flex flex-col items-center gap-2">
        <p class="text-sm text-muted">Small</p>
        <AvatarGroup size="sm">
          {users.slice(0, 4).map((user) => (
            <Avatar>
              <Avatar.Image alt={user.name} src={user.image} />
              <Avatar.Fallback name={user.name} />
            </Avatar>
          ))}
        </AvatarGroup>
      </div>
      <div class="flex flex-col items-center gap-2">
        <p class="text-sm text-muted">Medium (default)</p>
        <AvatarGroup size="md">
          {users.slice(0, 4).map((user) => (
            <Avatar>
              <Avatar.Image alt={user.name} src={user.image} />
              <Avatar.Fallback name={user.name} />
            </Avatar>
          ))}
        </AvatarGroup>
      </div>
      <div class="flex flex-col items-center gap-2">
        <p class="text-sm text-muted">Large</p>
        <AvatarGroup size="lg">
          {users.slice(0, 4).map((user) => (
            <Avatar>
              <Avatar.Image alt={user.name} src={user.image} />
              <Avatar.Fallback name={user.name} />
            </Avatar>
          ))}
        </AvatarGroup>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Sizes />
    </div>
  );
}
