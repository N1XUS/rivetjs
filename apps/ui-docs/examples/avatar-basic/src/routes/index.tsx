// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/avatar/basic.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Avatar } from "@rivetjs/ui/avatar";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import omarPhoto from "../assets/avatar-person-3.jpg?image";

export const head = { title: "Avatar: Usage" };

// #region demo
export function Basic() {
  return (
    <div class="flex items-center gap-4">
      <Avatar>
        <Avatar.Image alt="Omar Haddad" src={omarPhoto.src} />
        <Avatar.Fallback name="Omar Haddad" />
      </Avatar>
      <Avatar>
        <Avatar.Image alt="Martha Kelly" src={marthaPhoto.src} />
        <Avatar.Fallback name="Martha Kelly" />
      </Avatar>
      <Avatar>
        <Avatar.Fallback name="Ines Halloran" />
      </Avatar>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Basic />
    </div>
  );
}
