// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/card/default.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Icon } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { Link } from "@rivetjs/ui/link";

export const head = { title: "Card: Usage" };

// #region demo
export function Default() {
  return (
    <Card class="w-[400px]">
      <Card.Header>
        <Card.Title>Riverside hall</Card.Title>
        <Card.Description>Free on Thursday evening from 19:00. Room for 40 people, chairs included.</Card.Description>
      </Card.Header>
      <Card.Footer>
        <Link aria-label="See the calendar (opens in a new tab)" href="https://rivetjs.dev" rel="noopener noreferrer" target="_blank">
          See the calendar
          <Link.Icon aria-hidden="true" />
        </Link>
      </Card.Footer>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Default />
    </div>
  );
}
