import { ActivityGrid } from "@rivetjs/ui/activity-grid";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "ActivityGrid: Profile card" };

// #region demo
/** Made-up data: a few evenings a week. */
const REVIEWS = Array.from({ length: 182 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 5, 25 + i)).toISOString().slice(0, 10),
  count: [0, 0, 3, 1, 0, 5, 2][(i * 5 + Math.floor(i / 9)) % 7]!,
}));

function Profile() {
  return (
    <Card class="grid w-full max-w-lg gap-6">
      <div class="flex items-center gap-4">
        <Avatar size="lg">
          <Avatar.Fallback>AO</Avatar.Fallback>
        </Avatar>
        <div class="min-w-0 flex-1">
          <h2 class="text-base font-semibold">Ada Obi</h2>
          <p class="text-sm text-muted">Reviews maps and geodata, Lagos</p>
        </div>
        <Button size="sm" variant="secondary">
          Follow
        </Button>
      </div>
      <ActivityGrid aria-label="Reviews per day" data={REVIEWS} from="2026-06-25" thresholds={[2, 3, 5]}>
        <ActivityGrid.Legend>{REVIEWS.reduce((sum, day) => sum + day.count, 0)} reviews in six months</ActivityGrid.Legend>
      </ActivityGrid>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Profile />
    </div>
  );
}
