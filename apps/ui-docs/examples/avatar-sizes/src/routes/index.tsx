// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/avatar/sizes.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Avatar } from "@rivetjs/ui/avatar";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import omarPhoto from "../assets/avatar-person-3.jpg?image";
import nadiaPhoto from "../assets/avatar-person-4.jpg?image";

export const head = { title: "Avatar: Sizes" };

// #region demo
export function Sizes() {
  return (
    <div class="flex items-center gap-4">
      <Avatar size="sm">
        <Avatar.Image alt="Martha Kelly" src={marthaPhoto.src} />
        <Avatar.Fallback name="Martha Kelly" />
      </Avatar>
      <Avatar size="md">
        <Avatar.Image alt="Omar Haddad" src={omarPhoto.src} />
        <Avatar.Fallback name="Omar Haddad" />
      </Avatar>
      <Avatar size="lg">
        <Avatar.Image alt="Nadia Cole" src={nadiaPhoto.src} />
        <Avatar.Fallback name="Nadia Cole" />
      </Avatar>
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
