import { Avatar, type AvatarPalette } from "@rivetjs/ui/avatar";

export const head = { title: "Avatar: Own Palette" };

// #region demo
const TEAM = ["Ines Halloran", "Tom Wells", "Mira Okafor", "Jonas Lind", "Pilar Santos"];

const BRAND: Partial<AvatarPalette> = { hues: [[230, 310]] };

export function Team() {
  return (
    <div class="grid gap-4">
      {[undefined, BRAND].map((palette) => (
        <div class="flex gap-3">
          {TEAM.map((name) => (
            <Avatar role="img" aria-label={name}>
              <Avatar.Fallback name={name} palette={palette} />
            </Avatar>
          ))}
        </div>
      ))}
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Team />
    </div>
  );
}
