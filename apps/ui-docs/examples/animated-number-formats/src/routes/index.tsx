import { signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Button } from "@rivetjs/ui/button";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "AnimatedNumber: Formats" };

// #region demo
const VALUES = [0.274, 0.981, 0.055, 0.63, 1.206];

function Formats() {
  const step = signal(0);
  const locale = signal<string | null>("en-US");
  const value = () => VALUES[step() % VALUES.length]!;
  const language = () => locale() ?? "en-US";
  return (
    <div class="grid w-full max-w-sm gap-6">
      <Segment aria-label="Number format" class="justify-self-start" selectedKey={locale}>
        <Segment.Item id="en-US">English</Segment.Item>
        <Segment.Item id="de-DE">Deutsch</Segment.Item>
        <Segment.Item id="ar-EG">العربية</Segment.Item>
      </Segment>
      <dl class="grid gap-3 [&_dd]:text-xl [&_dd]:font-semibold [&_div]:flex [&_div]:items-baseline [&_div]:justify-between [&_dt]:text-sm [&_dt]:text-muted">
        <div>
          <dt>Revenue</dt>
          <dd>
            <AnimatedNumber id="revenue" value={value() * 48210} locale={language()} style="currency" currency="EUR" />
          </dd>
        </div>
        <div>
          <dt>Change</dt>
          <dd>
            <AnimatedNumber value={value() - 0.5} locale={language()} style="percent" signDisplay="always" />
          </dd>
        </div>
        <div>
          <dt>Views</dt>
          <dd>
            <AnimatedNumber value={value() * 9_400_000} locale={language()} notation="compact" />
          </dd>
        </div>
        <div>
          <dt>Transfer</dt>
          <dd>
            <AnimatedNumber value={value() * 800} locale={language()} style="unit" unit="gigabyte" maximumFractionDigits={1} />
          </dd>
        </div>
      </dl>
      <Button variant="secondary" onPress={() => step.set(step() + 1)}>
        Next values
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Formats />
    </div>
  );
}
