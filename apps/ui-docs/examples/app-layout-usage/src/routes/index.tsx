import { Icon } from "@rivetjs/kit/icon";
import { CalendarDays, Croissant, Package, Search, ShoppingBasket, Truck, Users, Wheat } from "lucide";
import { AppLayout } from "@rivetjs/ui/app-layout";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { Navbar } from "@rivetjs/ui/navbar";
import { SearchField } from "@rivetjs/ui/search-field";
import { Sidebar } from "@rivetjs/ui/sidebar";

export const head = { title: "AppLayout: Usage" };

const GROUPS = [
  {
    links: [
      { label: "Orders", icon: ShoppingBasket, count: 12 },
      { label: "Deliveries", icon: Truck, count: 3 },
      { label: "Calendar", icon: CalendarDays },
    ],
  },
  {
    label: "Kitchen",
    links: [
      { label: "Recipes", icon: Croissant },
      { label: "Stock", icon: Package, count: 2 },
      { label: "Team", icon: Users },
    ],
  },
];

function AppSidebar() {
  return (
    <Sidebar>
      <Sidebar.Content>
        {GROUPS.map((group) => (
          <Sidebar.Group>
            {group.label && <Sidebar.GroupLabel>{group.label}</Sidebar.GroupLabel>}
            <Sidebar.Menu>
              {group.links.map((link) => (
                <Sidebar.MenuItem>
                  <Sidebar.MenuButton href="#" isCurrent={link.label === "Orders"}>
                    <Icon icon={link.icon} size={16} />
                    <span>{link.label}</span>
                  </Sidebar.MenuButton>
                  {link.count && <Sidebar.MenuBadge>{link.count}</Sidebar.MenuBadge>}
                </Sidebar.MenuItem>
              ))}
            </Sidebar.Menu>
          </Sidebar.Group>
        ))}
      </Sidebar.Content>
      <Sidebar.Footer>
        <Sidebar.Menu>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton href="#" size="lg">
              <Avatar size="sm">
                <Avatar.Fallback name="Mira Kovač" />
              </Avatar>
              <span class="flex flex-col leading-tight">
                <span class="font-medium">Mira Kovač</span>
                <span class="text-xs text-muted">Head baker</span>
              </span>
            </Sidebar.MenuButton>
          </Sidebar.MenuItem>
        </Sidebar.Menu>
      </Sidebar.Footer>
    </Sidebar>
  );
}

const ORDERS = [
  { customer: "Café Lind", goods: "40 croissants, 12 rye", time: "06:10" },
  { customer: "Hotel Astoria", goods: "85 rolls, 20 baguettes", time: "06:25" },
  { customer: "Nord School", goods: "140 rolls", time: "06:40" },
  { customer: "Kiosk Pier 4", goods: "18 croissants", time: "06:45" },
  { customer: "Bistro Olga", goods: "9 sourdough", time: "07:05" },
  { customer: "Hotel Marin", goods: "60 rolls, 8 brioche", time: "07:20" },
];

function Orders() {
  return (
    <div class="p-6">
      <h1 class="text-2xl font-semibold">Orders</h1>
      <p class="mt-1 text-sm text-muted">Leaves the kitchen at 05:30</p>
      <ul class="mt-4 divide-y divide-separator text-sm">
        {ORDERS.map((order) => (
          <li class="flex items-center gap-4 py-3">
            <div class="min-w-0 flex-1">
              <p class="font-medium">{order.customer}</p>
              <p class="text-muted">{order.goods}</p>
            </div>
            <span class="shrink-0 text-muted tabular-nums">{order.time}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// #region demo
export function AppLayoutUsage() {
  return (
    <AppLayout id="app-layout-usage">
      <Navbar>
        <Sidebar.Trigger id="app-layout-usage-trigger" />
        <Navbar.Brand href="#">
          <span class="grid size-6 place-items-center rounded-md bg-accent text-accent-foreground">
            <Icon icon={Wheat} size={14} />
          </span>
          <span>Harbour Bakery</span>
        </Navbar.Brand>
        <AppLayout.Title>Orders</AppLayout.Title>
        <Navbar.Spacer />
        <SearchField aria-label="Search orders" class="w-48 max-sm:hidden">
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Search" />
          </SearchField.Group>
        </SearchField>
        <Button variant="ghost" size="sm" isIconOnly aria-label="Search orders" class="sm:hidden">
          <Icon icon={Search} size={16} />
        </Button>
      </Navbar>
      <AppSidebar />
      <AppLayout.Page>
        <Orders />
      </AppLayout.Page>
    </AppLayout>
  );
}
// #endregion

export default function Demo() {
  return <AppLayoutUsage />;
}
