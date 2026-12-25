import { signal } from "@rivetjs/reactivity";
import { ActivityGrid } from "@rivetjs/ui/activity-grid";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { BarList } from "@rivetjs/ui/bar-list";
import { Kpi } from "@rivetjs/ui/kpi";
import { KpiGroup } from "@rivetjs/ui/kpi-group";
import { Segment } from "@rivetjs/ui/segment";
import { Widget } from "@rivetjs/ui/widget";

export const head = { title: "AnimatedNumber: Dashboard" };

// #region demo
const PERIODS = {
  week: { visitors: 8421, signups: 212, revenue: 3180, pages: [3120, 1980, 1410, 1260] },
  month: { visitors: 36904, signups: 1048, revenue: 14260, pages: [9870, 11240, 4020, 7310] },
  year: { visitors: 412380, signups: 9716, revenue: 171900, pages: [98400, 121300, 131800, 60900] },
};
const PAGES = ["Pricing", "Docs", "Changelog", "Blog"];

/** Made-up releases: busy weekdays, quiet weekends, a break in August. */
const RELEASES = Array.from({ length: 365 }, (_, i) => {
  const day = new Date(Date.UTC(2025, 11, 24 + i));
  const isQuiet = day.getUTCDay() % 6 === 0 || day.getUTCMonth() === 7;
  return { date: day.toISOString().slice(0, 10), count: isQuiet ? 0 : (i * 7919) % 6 };
});

function Dashboard() {
  const period = signal<string | null>("week");
  const data = () => PERIODS[period() as keyof typeof PERIODS];
  return (
    <div class="grid w-full max-w-3xl gap-4">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <h1 class="text-lg font-semibold">Website</h1>
        <Segment aria-label="Period" size="sm" selectedKey={period}>
          <Segment.Item id="week">Week</Segment.Item>
          <Segment.Item id="month">Month</Segment.Item>
          <Segment.Item id="year">Year</Segment.Item>
        </Segment>
      </div>
      <KpiGroup class="w-full">
        <Kpi>
          <Kpi.Title>Visitors</Kpi.Title>
          <Kpi.Body>
            <AnimatedNumber id="visitors" class="text-2xl font-semibold" value={data().visitors} />
          </Kpi.Body>
        </Kpi>
        <KpiGroup.Separator />
        <Kpi>
          <Kpi.Title>Sign-ups</Kpi.Title>
          <Kpi.Body>
            <AnimatedNumber class="text-2xl font-semibold" value={data().signups} />
          </Kpi.Body>
        </Kpi>
        <KpiGroup.Separator />
        <Kpi>
          <Kpi.Title>Revenue</Kpi.Title>
          <Kpi.Body>
            <AnimatedNumber class="text-2xl font-semibold" value={data().revenue} style="currency" currency="USD" maximumFractionDigits={0} />
          </Kpi.Body>
        </Kpi>
      </KpiGroup>
      <Widget class="w-full">
        <Widget.Header>
          <Widget.Title>Top pages</Widget.Title>
          <Widget.Description>Views in this period</Widget.Description>
        </Widget.Header>
        <Widget.Content class="p-3">
          <BarList
            id="pages"
            aria-label="Top pages"
            items={PAGES.map((label, i) => ({ label, value: data().pages[i]! }))}
            renderValue={(item) => <AnimatedNumber value={item().value} />}
          />
        </Widget.Content>
      </Widget>
      <Widget class="w-full">
        <Widget.Header>
          <Widget.Title>Releases</Widget.Title>
          <Widget.Description>Last 12 months</Widget.Description>
        </Widget.Header>
        <Widget.Content class="p-4">
          <ActivityGrid aria-label="Releases per day" data={RELEASES} />
        </Widget.Content>
      </Widget>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Dashboard />
    </div>
  );
}
