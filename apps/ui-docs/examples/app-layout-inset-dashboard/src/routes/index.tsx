import { Icon } from "@rivetjs/kit/icon";
import { ChartColumn, ChevronsUpDown, CreditCard, Hexagon, House, LogOut, Settings, User, Users } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Avatar } from "@rivetjs/ui/avatar";
import { Dropdown } from "@rivetjs/ui/dropdown";
import { Kpi } from "@rivetjs/ui/kpi";
import { KpiGroup } from "@rivetjs/ui/kpi-group";
import { Label } from "@rivetjs/ui/label";
import { Navbar } from "@rivetjs/ui/navbar";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "AppLayout: Inset dashboard" };

const LINKS = [
  { label: "Dashboard", icon: House },
  { label: "Analytics", icon: ChartColumn },
  { label: "Customers", icon: Users },
  { label: "Billing", icon: CreditCard },
];

const METRICS = [
  { title: "Revenue", value: 48210, format: { style: "currency", currency: "USD", maximumFractionDigits: 0 }, trend: "up", change: "9.6%" },
  { title: "Active users", value: 3912, format: {}, trend: "up", change: "4.1%" },
  { title: "Churn", value: 0.018, format: { style: "percent", maximumFractionDigits: 1 }, trend: "down", change: "0.3 pt" },
] as const;

function UserMenu() {
  return (
    <Sidebar.Menu>
      <Sidebar.MenuItem>
        <Dropdown>
          <Sidebar.MenuButton id="aid-user" size="lg" aria-label="Account menu">
            <Avatar size="sm">
              <Avatar.Fallback name="Jonah Reyes" />
            </Avatar>
            <span class="flex flex-col leading-tight">
              <span class="font-medium">Jonah Reyes</span>
              <span class="text-xs text-muted">jonah@northwind.test</span>
            </span>
            <Icon icon={ChevronsUpDown} size={16} class="ms-auto" />
          </Sidebar.MenuButton>
          <Dropdown.Popover placement="right bottom">
            <Dropdown.Menu aria-label="Account">
              <Dropdown.Item id="profile" textValue="Profile">
                <Icon icon={User} size={16} />
                <Label>Profile</Label>
              </Dropdown.Item>
              <Dropdown.Item id="settings" textValue="Settings">
                <Icon icon={Settings} size={16} />
                <Label>Settings</Label>
              </Dropdown.Item>
              <Dropdown.Item id="logout" textValue="Log out">
                <Icon icon={LogOut} size={16} />
                <Label>Log out</Label>
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
      </Sidebar.MenuItem>
    </Sidebar.Menu>
  );
}

function AppSidebar() {
  return (
    <Sidebar>
      <Sidebar.Content>
        <Sidebar.Group>
          <Sidebar.GroupLabel>Overview</Sidebar.GroupLabel>
          <Sidebar.Menu>
            {LINKS.map((link, i) => (
              <Sidebar.MenuItem>
                <Sidebar.MenuButton href="#" isCurrent={i === 0}>
                  <Icon icon={link.icon} size={16} />
                  <span>{link.label}</span>
                </Sidebar.MenuButton>
              </Sidebar.MenuItem>
            ))}
          </Sidebar.Menu>
        </Sidebar.Group>
      </Sidebar.Content>
      <Sidebar.Footer>
        <UserMenu />
      </Sidebar.Footer>
    </Sidebar>
  );
}

const CUSTOMERS = [
  ["Halden Logistics", "$9,400"],
  ["Pine & Partners", "$7,150"],
  ["Studio Marel", "$5,900"],
];

const INVOICES = [
  ["1048, Studio Marel", "$1,900"],
  ["1047, Halden Logistics", "$2,350"],
  ["1046, Pine & Partners", "$780"],
];

function Figures(props: { title: string; rows: string[][] }) {
  return (
    <section>
      <h2 class="text-sm font-semibold">{props.title}</h2>
      <ul class="mt-1 divide-y divide-separator text-sm">
        {props.rows.map(([name, amount]) => (
          <li class="flex justify-between gap-4 py-3">
            <span class="min-w-0 truncate">{name}</span>
            <span class="text-muted tabular-nums">{amount}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Dashboard() {
  return (
    <div class="flex flex-col gap-6 px-4 py-6 md:px-6">
      <h1 class="text-xl font-semibold">Dashboard</h1>
      <KpiGroup id="aid-kpis">
        {METRICS.map((metric, i) => (
          <>
            {i > 0 ? <KpiGroup.Separator /> : null}
            <Kpi>
              <Kpi.Title>{metric.title}</Kpi.Title>
              <Kpi.Body>
                <Kpi.Value value={metric.value} formatOptions={metric.format} />
                <Kpi.Trend trend={metric.trend} isInverted={metric.title === "Churn"}>
                  {metric.change}
                </Kpi.Trend>
              </Kpi.Body>
            </Kpi>
          </>
        ))}
      </KpiGroup>
      <div class="grid gap-4 md:grid-cols-2">
        <Figures title="Top customers" rows={CUSTOMERS} />
        <Figures title="Newest invoices" rows={INVOICES} />
      </div>
    </div>
  );
}

// #region demo
export function AppLayoutInsetDashboard() {
  return (
    <AppLayout id="app-layout-inset-dashboard" variant="inset" collapsible="offcanvas">
      <Navbar>
        <Sidebar.Trigger id="aid-trigger" />
        <Navbar.Brand>
          <Icon icon={Hexagon} size={16} />
          <span>Northwind</span>
        </Navbar.Brand>
        <AppLayout.Title>Dashboard</AppLayout.Title>
      </Navbar>
      <AppSidebar />
      <AppLayout.Page>
        <Dashboard />
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion

export default function Demo() {
  return <AppLayoutInsetDashboard />;
}
