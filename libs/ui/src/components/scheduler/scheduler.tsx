import {
  Scheduler as SchedulerPrimitive,
  type SchedulerProps as SchedulerPrimitiveProps,
  type SchedulerHeaderApi,
  type SchedulerClassNames as CdkClasses,
} from "@rivetjs/cdk/scheduler";
import { Icon } from "@rivetjs/kit/icon";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide";
import { Show } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { schedulerVariants, type SchedulerVariants } from "../../../styles/src/components/scheduler/index.ts";
import { Button } from "../button/index.ts";
import { ButtonGroup } from "../button-group/index.ts";
import { Segment } from "../segment/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

/** Classes of yours for the single parts, such as `event` or `toolbar`. */
export type SchedulerClassNames = CdkClasses & {
  /** Added to the classes of the box around everything. */
  base?: string;
};

/** Props of the scheduler: its events, view and date from the cdk, and how it looks. */
export interface SchedulerProps<T = unknown>
  extends Omit<SchedulerPrimitiveProps<T>, "classNames">, SchedulerVariants {
  /** Classes added to ours, part by part. They also reach the panels and menus that open over the page. */
  classNames?: SchedulerClassNames;
}

/** The functions that give the class of each part. */
type Slots = ReturnType<typeof schedulerVariants>;
const SLOTS: Record<string, Slots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (variant: SchedulerVariants["variant"], density: SchedulerVariants["density"]): Slots =>
  (SLOTS[`${variant}|${density}`] ??= schedulerVariants({ variant, density }));

/** How many events lie above each other in a day before the rest goes into "more". */
const LANES = { compact: 3, default: 4, comfortable: 5 };

/** A calendar of events by month, week or day, which people can move, stretch and create. */
export function Scheduler<T = unknown>(props: SchedulerProps<T>): JSX.Element {
  portalTheme();
  const [local, rest] = splitLive(props, [
    "class",
    "classNames",
    "variant",
    "density",
    "visibleLanes",
    "toolbar",
    "renderHeader",
  ]);
  /** The classes for the look as it is now. */
  const slots = () => slotsFor(local.variant, local.density);
  /** Events above each other in a day: the given number, else as many as the density has room for. */
  const visibleLanes = () => {
    const given = typeof local.visibleLanes === "function" ? local.visibleLanes() : local.visibleLanes;
    return given === undefined || given === "auto" ? LANES[local.density ?? "default"] : given;
  };
  /** The classes of all parts, ours with those of the app. */
  const classes = (): CdkClasses => {
    const ours = slots();
    // `local.classNames` in full each time: the build reads it to leave out tailwind-merge.
    return {
      toolbar: ours.toolbar({ class: local.classNames?.toolbar }),
      title: ours.title({ class: local.classNames?.title }),
      grid: ours.grid({ class: local.classNames?.grid }),
      header: ours.header({ class: local.classNames?.header }),
      cell: ours.cell({ class: local.classNames?.cell }),
      slot: ours.slot({ class: local.classNames?.slot }),
      allDay: ours.allDay({ class: local.classNames?.allDay }),
      event: ours.event({ class: local.classNames?.event }),
      eventTitle: ours.eventTitle({ class: local.classNames?.eventTitle }),
      eventTime: ours.eventTime({ class: local.classNames?.eventTime }),
      more: ours.more({ class: local.classNames?.more }),
      morePanel: ours.morePanel({ class: local.classNames?.morePanel }),
      moreOverlay: ours.moreOverlay({ class: local.classNames?.moreOverlay }),
      nowLine: ours.nowLine({ class: local.classNames?.nowLine }),
      handle: ours.handle({ class: local.classNames?.handle }),
      menu: ours.menu({ class: local.classNames?.menu }),
      menuPopover: ours.menuPopover({ class: local.classNames?.menuPopover }),
    };
  };
  /** Our toolbar, for an app that draws none itself. */
  const ourToolbar = (api: SchedulerHeaderApi) => (
    <Show when={() => local.toolbar !== false}>
      {() => <SchedulerHeader api={api} classNames={classes()} density={local.density} />}
    </Show>
  );
  const renderHeader = local.renderHeader ?? ourToolbar;
  return (
    <SchedulerPrimitive
      {...(rest as SchedulerPrimitiveProps<T>)}
      data-slot="scheduler"
      data-density={local.density ?? "default"}
      class={
        "rv-Scheduler " +
        slots().base({ class: [local.classNames?.base, local.class].filter(Boolean).join(" ") })
      }
      classNames={classes()}
      visibleLanes={visibleLanes()}
      renderHeader={renderHeader}
    />
  );
}

/** What our toolbar needs from the scheduler around it. */
interface SchedulerHeaderProps {
  /** Title, view and words of the scheduler, and the steps through time. */
  api: SchedulerHeaderApi;
  /** The classes of all parts, of which the toolbar takes two. */
  classNames: CdkClasses;
  /** Room between the lines. The tight one gets smaller tabs. */
  density: SchedulerVariants["density"];
}

/** Our toolbar: back, forward and today, the title of the shown time, and the choice of the view. */
function SchedulerHeader(props: SchedulerHeaderProps): JSX.Element {
  const api = props.api;
  return (
    <div class={props.classNames.toolbar}>
      <div class="scheduler__navigation">
        <ButtonGroup size="sm" variant="tertiary">
          <Button isIconOnly aria-label={api.labels.previous()} onPress={() => api.previous()}>
            <Icon icon={ChevronLeft} />
          </Button>
          <Button isIconOnly aria-label={api.labels.next()} onPress={() => api.next()}>
            <Icon icon={ChevronRight} />
          </Button>
        </ButtonGroup>
        <Button size="sm" variant="secondary" onPress={() => api.today()}>
          <Icon icon={CalendarDays} />
          {api.labels.today()}
        </Button>
      </div>
      <h2 class={props.classNames.title}>{api.title()}</h2>
      <Segment
        size={props.density === "compact" ? "sm" : "md"}
        selectedKey={api.view()}
        onSelectionChange={(key) => api.setView(key as "month" | "week" | "day")}
        aria-label={api.labels.viewSwitch()}
      >
        <Segment.Item id="month">{api.labels.month()}</Segment.Item>
        <Segment.Item id="week">{api.labels.week()}</Segment.Item>
        <Segment.Item id="day">{api.labels.day()}</Segment.Item>
      </Segment>
    </div>
  );
}
